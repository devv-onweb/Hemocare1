import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { getProfile, updateProfile } from '../controllers/auth.controller.js';
import {
  getMedicines,
  placeMedicineOrder,
  getPatientOrders,
  bookMeeting,
  getPatientMeetings,
  getCamps,
} from '../controllers/patient.controller.js';
import {
  getDoctors,
  setPreferredDoctor,
  sendMessageToDoctor,
  getDoctorMessages,
} from '../controllers/doctor.controller.js';
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  generateHealthTip,
} from '../controllers/notification.controller.js';
import {
  uploadMiddleware,
  uploadAndAnalyzeReport,
  getUserReports,
  deleteReport,
} from '../controllers/report.controller.js';
import {
  handleChatMessage,
  getChatHistory,
} from '../controllers/chatbot.controller.js';

const router = Router();

// -------------------------------------------------------------
// PROFILE & VITALS
// -------------------------------------------------------------
router.get('/profile', verifyToken, getProfile);
router.put('/profile', verifyToken, updateProfile);
router.get('/me', verifyToken, getProfile);

// -------------------------------------------------------------
// FEATURE A: Medicines Catalog & Orders
// -------------------------------------------------------------
router.get('/medicines', getMedicines);
router.post('/medicines/order', verifyToken, placeMedicineOrder);
router.get('/orders', verifyToken, getPatientOrders);

// -------------------------------------------------------------
// FEATURE B: Doctor Meetings & Preferred Doctor
// -------------------------------------------------------------
router.post('/meetings', verifyToken, bookMeeting);
router.get('/meetings', verifyToken, getPatientMeetings);
router.get('/doctors', verifyToken, getDoctors);
router.post('/doctors/:id/prefer', verifyToken, setPreferredDoctor);
router.post('/doctors/:id/messages', verifyToken, sendMessageToDoctor);
router.get('/doctors/:id/messages', verifyToken, getDoctorMessages);

// -------------------------------------------------------------
// FEATURE C: Blood Donation Camps
// -------------------------------------------------------------
router.get('/camps', getCamps);

// -------------------------------------------------------------
// FEATURE D: Health Notifications
// -------------------------------------------------------------
router.get('/notifications', verifyToken, getUserNotifications);
router.patch('/notifications/read-all', verifyToken, markAllNotificationsAsRead);
router.put('/notifications/read-all', verifyToken, markAllNotificationsAsRead);
router.patch('/notifications/:id/read', verifyToken, markNotificationAsRead);
router.put('/notifications/:id/read', verifyToken, markNotificationAsRead);
router.delete('/notifications/:id', verifyToken, deleteNotification);
router.delete('/notifications', verifyToken, clearAllNotifications);
router.post('/notifications/tip', verifyToken, generateHealthTip);

// -------------------------------------------------------------
// FEATURE E: Pathology Reports & AI Diagnosis
// -------------------------------------------------------------
router.post('/reports/upload', verifyToken, uploadMiddleware, uploadAndAnalyzeReport);
router.post('/reports', verifyToken, uploadMiddleware, uploadAndAnalyzeReport);
router.get('/reports', verifyToken, getUserReports);
router.delete('/reports/:id', verifyToken, deleteReport);

// -------------------------------------------------------------
// FEATURE F: AI Chatbot Assistant
// -------------------------------------------------------------
router.post('/chatbot', verifyToken, handleChatMessage);
router.post('/chatbot/message', verifyToken, handleChatMessage);
router.get('/chatbot/history', verifyToken, getChatHistory);

export default router;
