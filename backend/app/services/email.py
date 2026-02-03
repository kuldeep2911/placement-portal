"""
Email Service
SMTP email sending with templates
"""
import asyncio
from typing import List, Optional
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import aiosmtplib
from jinja2 import Template

from app.config import settings


class EmailService:
    """Service for sending emails."""
    
    def __init__(self):
        self.host = settings.SMTP_HOST
        self.port = settings.SMTP_PORT
        self.username = settings.SMTP_USER
        self.password = settings.SMTP_PASSWORD
        self.from_email = settings.SMTP_FROM_EMAIL
        self.from_name = settings.SMTP_FROM_NAME
    
    async def send_email(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> bool:
        """
        Send an email.
        
        Args:
            to_email: Recipient email
            subject: Email subject
            html_content: HTML body
            text_content: Plain text body (optional)
        
        Returns:
            True if sent successfully
        """
        try:
            message = MIMEMultipart("alternative")
            message["From"] = f"{self.from_name} <{self.from_email}>"
            message["To"] = to_email
            message["Subject"] = subject
            
            if text_content:
                message.attach(MIMEText(text_content, "plain"))
            message.attach(MIMEText(html_content, "html"))
            
            await aiosmtplib.send(
                message,
                hostname=self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                start_tls=True,
            )
            return True
        except Exception as e:
            print(f"Email sending failed: {e}")
            return False
    
    async def send_activation_email(
        self,
        to_email: str,
        student_name: str,
        activation_token: str
    ) -> bool:
        """
        Send account activation email.
        
        Args:
            to_email: Student email
            student_name: Student's name
            activation_token: Secure activation token
        
        Returns:
            True if sent successfully
        """
        activation_url = f"{settings.FRONTEND_URL}/activate?token={activation_token}"
        
        subject = "Activate Your MUJ Placement Portal Account"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #F97316, #FB923C); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .header h1 {{ color: white; margin: 0; font-size: 24px; }}
                .content {{ background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }}
                .button {{ display: inline-block; background: #F97316; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }}
                .button:hover {{ background: #EA580C; }}
                .footer {{ text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }}
                .highlight {{ background: #FEF3C7; padding: 15px; border-radius: 8px; border-left: 4px solid #F97316; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎓 MUJ Placement Portal</h1>
                </div>
                <div class="content">
                    <h2>Welcome, {student_name}! 👋</h2>
                    <p>Your account has been created on the MUJ Placement Portal. You're just one step away from accessing placement opportunities!</p>
                    
                    <div class="highlight">
                        <strong>📧 Your Login Email:</strong> {to_email}
                    </div>
                    
                    <p>Click the button below to activate your account and set your password:</p>
                    
                    <center>
                        <a href="{activation_url}" class="button">Activate My Account →</a>
                    </center>
                    
                    <p><small>This link will expire in 48 hours. If you didn't expect this email, please ignore it.</small></p>
                    
                    <p>After activation, you'll be able to:</p>
                    <ul>
                        <li>✅ Complete your profile with skills and projects</li>
                        <li>✅ View and apply to job opportunities</li>
                        <li>✅ Track your application status</li>
                    </ul>
                </div>
                <div class="footer">
                    <p>MUJ Placement Cell | Manipal University Jaipur</p>
                    <p>This is an automated email. Please do not reply.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        text_content = f"""
        Welcome to MUJ Placement Portal, {student_name}!
        
        Your account has been created. Click the link below to activate:
        {activation_url}
        
        This link expires in 48 hours.
        
        - MUJ Placement Cell
        """
        
        return await self.send_email(to_email, subject, html_content, text_content)
    
    async def send_bulk_activation_emails(
        self,
        recipients: List[dict]  # [{"email": "...", "name": "...", "token": "..."}]
    ) -> dict:
        """
        Send activation emails in bulk.
        
        Args:
            recipients: List of recipient dicts
        
        Returns:
            Dict with success/failure counts
        """
        results = {"sent": 0, "failed": 0, "errors": []}
        
        for recipient in recipients:
            success = await self.send_activation_email(
                to_email=recipient["email"],
                student_name=recipient["name"],
                activation_token=recipient["token"]
            )
            
            if success:
                results["sent"] += 1
            else:
                results["failed"] += 1
                results["errors"].append(recipient["email"])
            
            # Rate limiting
            await asyncio.sleep(0.1)
        
        return results


# Singleton instance
email_service = EmailService()
