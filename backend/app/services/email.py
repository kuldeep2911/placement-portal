"""
Email Service
Resend API integration for transactional emails
"""
import asyncio
from typing import List, Optional
import httpx
import logging
from app.config import settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"

class EmailService:
    """Service for sending emails via Resend API."""
    
    def __init__(self):
        # Configure logging to console if not already configured
        if not logger.handlers:
            console_handler = logging.StreamHandler()
            console_handler.setLevel(logging.INFO)
            formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
            console_handler.setFormatter(formatter)
            logger.addHandler(console_handler)
            logger.setLevel(logging.INFO)
    
    async def send_email(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> bool:
        """
        Send email using Resend API.
        Returns True if successful, False otherwise.
        Never raises fatal exception.
        """
        if not settings.RESEND_API_KEY:
            logger.warning(f"⚠️ RESEND_API_KEY not set. Simulating email to {to_email}")
            logger.info(f"Subject: {subject}")
            return True

        try:
            payload = {
                "from": settings.EMAIL_FROM,
                "to": [to_email],
                "subject": subject,
                "html": html_content,
            }
            
            # Include text content if provided (good practice for deliverability)
            if text_content:
                payload["text"] = text_content

            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    RESEND_URL,
                    headers={
                        "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )

            if response.status_code >= 400:
                logger.error(f"Resend API error: {response.status_code} - {response.text}")
                return False

            logger.info(f"Email successfully sent to {to_email}")
            return True

        except Exception as e:
            logger.exception(f"Email sending failed to {to_email}: {str(e)}")
            return False
            
    # --- Helper methods preserved from original implementation ---
    
    async def send_activation_email(
        self,
        to_email: str,
        student_name: str,
        activation_token: str
    ) -> bool:
        """
        Send account activation email.
        """
        activation_url = f"{settings.FRONTEND_URL}/activate?token={activation_token}"
        
        # --- DEV MODE: Log the link for manual activation ---
        print(f"\n{'='*60}")
        print(f"🔑 MANUAL ACTIVATION LINK for {to_email}")
        print(f"🔗 URL: {activation_url}")
        print(f"{'='*60}\n", flush=True)
        # ---------------------------------------------------
        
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
            
            # Rate limiting regarding Resend API limits (usually quite high, but good to be safe)
            await asyncio.sleep(0.1)
        
        return results


    async def send_admin_invitation_email(
        self,
        to_email: str,
        role: str,
        activation_token: str,
        branch: str = None
    ) -> bool:
        """
        Send admin/department-admin invitation email.
        """
        activation_url = f"{settings.FRONTEND_URL}/activate?token={activation_token}"
        
        # --- DEV MODE: Log the link for manual activation ---
        print(f"\n{'='*60}")
        print(f"🔑 MANUAL ADMIN INVITE LINK for {to_email}")
        print(f"🔗 URL: {activation_url}")
        print(f"{'='*60}\n", flush=True)
        # ---------------------------------------------------
        
        role_display = "Admin" if role == "admin" else f"Department Admin ({branch})"
        
        subject = f"You've been invited as {role_display} — MUJ Placement Portal"
        
        role_desc = "full admin access to manage all students, jobs, rankings, and system settings" if role == "admin" else f"department admin access for the {branch} branch"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #6366F1, #8B5CF6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .header h1 {{ color: white; margin: 0; font-size: 24px; }}
                .content {{ background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }}
                .button {{ display: inline-block; background: #6366F1; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }}
                .button:hover {{ background: #4F46E5; }}
                .footer {{ text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }}
                .highlight {{ background: #EEF2FF; padding: 15px; border-radius: 8px; border-left: 4px solid #6366F1; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎓 MUJ Placement Portal</h1>
                </div>
                <div class="content">
                    <h2>You've been invited! 🎉</h2>
                    <p>You have been invited to join the MUJ Placement Portal as <strong>{role_display}</strong>.</p>
                    
                    <div class="highlight">
                        <strong>📧 Your Login Email:</strong> {to_email}<br>
                        <strong>🔑 Role:</strong> {role_display}
                    </div>
                    
                    <p>You will have {role_desc}.</p>
                    
                    <p>Click the button below to activate your account and set your password:</p>
                    
                    <center>
                        <a href="{activation_url}" class="button">Activate My Account →</a>
                    </center>
                    
                    <p><small>This link will expire in 48 hours. If you didn't expect this email, please ignore it.</small></p>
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
        You've been invited to MUJ Placement Portal as {role_display}!
        
        Click the link below to activate your account:
        {activation_url}
        
        This link expires in 48 hours.
        
        - MUJ Placement Cell
        """
        
        return await self.send_email(to_email, subject, html_content, text_content)


# Singleton instance
email_service = EmailService()
