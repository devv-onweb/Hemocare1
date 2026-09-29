import { Response } from 'express';
import { AuthenticatedRequest } from '../types/auth.types.js';
import { Role } from '../types/enums.js';
import { BloodCareAIChatbot } from '../services/chatbot/BloodCareAIChatbot.js';
import { prisma } from '../config/db.js';

/**
 * Controller: handleChatMessage
 * POST /api/chatbot/message
 */
export const handleChatMessage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { message, role: bodyRole, hospitalId, requestId } = req.body;

    if (typeof message !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Message field must be a valid string.',
      });
      return;
    }

    // Determine user role and user ID from authenticated token (preferred) or request body
    const userId = req.user?.id || 'anonymous-user';
    const role = (req.user?.role || bodyRole || Role.PATIENT) as Role;

    // If the logged-in user is PATIENT or USER, automatically pass their patientId (do not trust client-supplied patientId)
    let patientId: string | undefined = undefined;
    if (req.user && (req.user.role === Role.PATIENT || (req.user.role as string) === 'USER')) {
      patientId = req.user.id;
    }

    const result = await BloodCareAIChatbot.processMessage({
      message,
      userId,
      role,
      hospitalId,
      requestId,
      patientId,
    });

    // If this was a patient health assistant message, persist to ChatMessage model
    if (patientId) {
      try {
        await prisma.chatMessage.create({
          data: {
            patientId,
            role: 'user',
            content: message.trim(),
          },
        });

        await prisma.chatMessage.create({
          data: {
            patientId,
            role: 'assistant',
            content: result.reply,
          },
        });
      } catch (dbErr) {
        console.warn('Could not persist ChatMessage:', dbErr);
      }
    }

    res.status(200).json({
      success: true,
      reply: result.reply,
      suggestions: result.suggestions,
      safe: result.safe,
      intent: result.intent,
      emergencyRedirect: result.emergencyRedirect || false,
      data: result.data || null,
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process chatbot request.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: getChatHistory
 * GET /api/chatbot/history
 * Returns last 20 chat messages for the patient
 */
export const getChatHistory = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const patientId = req.user?.id || (req.query.patientId as string);

    if (!patientId) {
      res.status(400).json({
        success: false,
        message: 'Patient ID is required to fetch chat history.',
      });
      return;
    }

    const messages = await prisma.chatMessage.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Sort chronologically ascending for the frontend chat view
    const sorted = [...messages].sort(
      (a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    res.status(200).json({
      success: true,
      data: sorted,
    });
  } catch (error) {
    console.error('Failed to get chat history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat history.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

