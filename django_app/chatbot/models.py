from django.db import models
from django.conf import settings

class ChatSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='chat_sessions')
    title = models.CharField(max_length=200, default='Health & Hematology Guidance')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Chat Session ({self.user.username}) - {self.created_at.strftime('%d-%m-%Y %H:%M')}"


class ChatMessage(models.Model):
    SENDER_CHOICES = (
        ('USER', 'User / Patient'),
        ('AI', 'Hemocare AI Assistant'),
    )

    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name='messages')
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES)
    message_text = models.TextField()
    ml_predicted_class = models.CharField(max_length=255, null=True, blank=True)
    ml_confidence = models.FloatField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.sender}] {self.message_text[:40]}..."
