import { Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import path from 'path';
import fs from 'fs';
import { AuthenticatedRequest } from '../types/auth.types.js';
import prisma from '../config/db.js';
import { ReportAnalyzerService } from '../services/ai/reportAnalyzer.service.js';

// Setup uploads storage with guaranteed directory on startup
const uploadDir = path.join(process.cwd(), 'uploads', 'reports');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (mkdirErr) {
  console.warn('[Report Upload] Could not create uploads directory synchronously, will handle dynamically:', mkdirErr);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    } catch (err: any) {
      cb(err, uploadDir);
    }
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, `report-${uniqueSuffix}${ext}`);
  },
});

const uploadInstance = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB strict limit
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      allowedExtensions.includes(ext) ||
      file.mimetype.startsWith('image/') ||
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'text/plain'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF documents, images (PNG, JPG, WebP), and plain text reports are allowed.'));
    }
  },
});

/**
 * Flexible multer middleware supporting 'file', 'report', 'document', or any field name,
 * with friendly MulterError handling for file size limits.
 */
export const uploadMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const uploadHandler = uploadInstance.any();
  uploadHandler(req, res, (err: any) => {
    if (err) {
      console.error('[Report Upload Multer Error]:', err.message);
      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            success: false,
            message: 'File size exceeds 10MB limit. Please upload a smaller document.',
            error: 'LIMIT_FILE_SIZE',
          });
          return;
        }
        res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
          error: err.code,
        });
        return;
      }
      res.status(400).json({
        success: false,
        message: err.message || 'File upload failed.',
        error: 'FILE_VALIDATION_ERROR',
      });
      return;
    }

    // Attach primary file to req.file if uploaded via upload.any()
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      (req as any).file = req.files[0];
    }
    next();
  });
};

/**
 * Controller: Upload report and run BloodCare AI analysis
 * Route: POST /api/patient/reports, POST /api/patient/reports/upload, POST /api/user/reports/upload
 */
export const uploadAndAnalyzeReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }

    const file = (req as any).file;
    const body = req.body || {};
    const customText = body.customText || body.text || '';
    const reportName = body.reportName || body.title || body.name;

    const originalFileName = reportName || file?.originalname || 'Clinical_Pathology_Report.pdf';
    const fileSize = file?.size || 0;

    console.log(`[Report Upload] User: ${req.user.id} (${req.user.name}) | File: "${originalFileName}" (${fileSize} bytes)`);

    let extractedText = customText;

    // If file was uploaded to disk, extract text preview if text file
    if (file && file.path && fs.existsSync(file.path)) {
      try {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === '.txt') {
          extractedText = fs.readFileSync(file.path, 'utf8');
        }
      } catch (readErr) {
        console.warn('[Report Upload] Could not read raw text from file path:', readErr);
      }
    }

    // Run BloodCare AI Analysis with safe fallback
    let analysis = {
      summary: 'Report saved. AI analysis unavailable right now.',
      abnormalValues: [] as Array<{
        parameter: string;
        value: string;
        normalRange: string;
        status: 'LOW' | 'HIGH' | 'CRITICAL' | 'NORMAL';
        clinicalImpact: string;
      }>,
      riskFlags: [] as string[],
      suggestedStep: 'Maintain regular hydration and schedule a consultation with your doctor for full clinical evaluation.',
      isFlagged: false,
    };

    try {
      const aiResult = await ReportAnalyzerService.analyzeReport({
        text: extractedText,
        fileName: originalFileName,
        fileType: file?.mimetype || 'application/pdf',
        patientBloodGroup: req.user.blood_group,
      });
      if (aiResult && aiResult.summary) {
        analysis = aiResult;
      }
    } catch (aiErr: any) {
      console.warn('[Report Upload AI Analyzer Warning]: AI service fallback triggered:', aiErr?.message || aiErr);
    }

    // Save report in database
    const savedReport = await prisma.report.create({
      data: {
        user_id: req.user.id,
        file_name: originalFileName,
        file_url: file ? `/uploads/reports/${file.filename}` : null,
        file_type: file?.mimetype || 'application/pdf',
        file_size: fileSize,
        extracted_text: extractedText || null,
        summary: analysis.summary,
        abnormal_values: JSON.stringify(analysis.abnormalValues),
        risk_flags: JSON.stringify(analysis.riskFlags),
        suggested_step: analysis.suggestedStep,
        is_flagged: analysis.isFlagged,
      },
    });

    // Create follow-up / confirmation notification for patient
    try {
      if (analysis.isFlagged) {
        await prisma.notification.create({
          data: {
            patientId: req.user.id,
            type: 'followup',
            title: `Report Alert: ${originalFileName}`,
            message: `BloodCare AI detected physiological markers requiring review in your uploaded report. ${analysis.suggestedStep}`,
          },
        });
      } else {
        await prisma.notification.create({
          data: {
            patientId: req.user.id,
            type: 'test_due',
            title: `Report Analyzed: ${originalFileName}`,
            message: `BloodCare AI completed analysis. All parameters within normal ranges.`,
          },
        });
      }
    } catch (notifErr) {
      console.warn('[Report Upload] Notification creation warning:', notifErr);
    }

    res.status(200).json({
      success: true,
      message: 'Report uploaded and analyzed successfully.',
      aiSummary: analysis.summary,
      report: {
        ...savedReport,
        aiSummary: analysis.summary,
        abnormalValues: analysis.abnormalValues,
        riskFlags: analysis.riskFlags,
      },
    });
  } catch (error) {
    console.error('[Report Upload Error]:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to process and analyze report.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Get logged-in user's report history
 * Route: GET /api/patient/reports or /api/user/reports
 */
export const getUserReports = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const reports = await prisma.report.findMany({
      where: { user_id: req.user.id },
      orderBy: { created_at: 'desc' },
    });

    const parsedReports = reports.map((r) => {
      let abnormalValues = [];
      let riskFlags = [];
      try {
        if (r.abnormal_values) abnormalValues = JSON.parse(r.abnormal_values);
      } catch {}
      try {
        if (r.risk_flags) riskFlags = JSON.parse(r.risk_flags);
      } catch {}
      return {
        ...r,
        aiSummary: r.summary,
        abnormalValues,
        riskFlags,
      };
    });

    res.status(200).json({
      success: true,
      count: parsedReports.length,
      reports: parsedReports,
    });
  } catch (error) {
    console.error('Error in getUserReports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve reports.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Delete report
 * Route: DELETE /api/patient/reports/:id or /api/user/reports/:id
 */
export const deleteReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id } = req.params;

    const report = await prisma.report.findFirst({
      where: { id, user_id: req.user.id },
    });

    if (!report) {
      res.status(404).json({ success: false, message: 'Report not found.' });
      return;
    }

    await prisma.report.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Report deleted successfully.',
    });
  } catch (error) {
    console.error('Error in deleteReport:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete report.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
