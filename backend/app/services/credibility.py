"""
Credibility Service
Evidence-based trust scoring for student profiles
"""
from decimal import Decimal
from typing import Dict, List, Optional
import re
from urllib.parse import urlparse

from app.models.student import Student


class CredibilityService:
    """
    Service for calculating student trust/credibility scores.
    
    Uses evidence-based scoring:
    - URL verification
    - Cross-consistency checks
    - Timeline validation
    - Source credibility weighting
    """
    
    # Trusted domains for different evidence types
    TRUSTED_DOMAINS = {
        "github": ["github.com", "gitlab.com", "bitbucket.org"],
        "linkedin": ["linkedin.com"],
        "certificates": [
            "coursera.org", "udemy.com", "edx.org", "udacity.com",
            "credly.com", "credential.net", "youracclaim.com",
            "aws.amazon.com", "google.com", "microsoft.com"
        ],
        "portfolio": [
            "vercel.app", "netlify.app", "github.io", "heroku.com",
            "web.app", "firebaseapp.com"
        ]
    }
    
    def calculate_trust_score(self, student: Student) -> Dict:
        """
        Calculate comprehensive trust score for a student.
        
        Args:
            student: Student instance
        
        Returns:
            Dict with overall score and breakdown
        """
        # Calculate component scores
        evidence_score = self._calculate_evidence_score(student)
        consistency_score = self._calculate_consistency_score(student)
        verification_score = self._calculate_verification_score(student)
        completeness_score = self._calculate_completeness_score(student)
        
        # Weighted average
        weights = {
            "evidence": 0.35,
            "consistency": 0.25,
            "verification": 0.25,
            "completeness": 0.15
        }
        
        overall = (
            evidence_score * weights["evidence"] +
            consistency_score * weights["consistency"] +
            verification_score * weights["verification"] +
            completeness_score * weights["completeness"]
        )
        
        return {
            "overall": round(Decimal(overall), 2),
            "breakdown": {
                "evidence_score": evidence_score,
                "consistency_score": consistency_score,
                "verification_score": verification_score,
                "completeness_score": completeness_score
            },
            "level": self._get_trust_level(overall)
        }
    
    def _calculate_evidence_score(self, student: Student) -> float:
        """Score based on evidence links (GitHub, certificates, demos)."""
        score = 50  # Base score
        
        # GitHub profile (20 points)
        if student.github_url and self._is_valid_url(student.github_url, "github"):
            score += 20
        
        # LinkedIn (10 points)
        if student.linkedin_url and self._is_valid_url(student.linkedin_url, "linkedin"):
            score += 10
        
        # Projects with evidence (max 15 points)
        projects = student.projects or []
        projects_with_evidence = sum(
            1 for p in projects 
            if p.get("github_url") or p.get("demo_url")
        )
        score += min(projects_with_evidence * 5, 15)
        
        # Certifications with valid URLs (max 5 points)
        certifications = student.certifications or []
        certs_with_urls = sum(
            1 for c in certifications 
            if c.get("credential_url") and self._is_trusted_domain(
                c.get("credential_url"), "certificates"
            )
        )
        score += min(certs_with_urls * 2.5, 5)
        
        return min(score, 100)
    
    def _calculate_consistency_score(self, student: Student) -> float:
        """Score based on cross-consistency of profile data."""
        score = 70  # Base score
        issues = []
        
        # Check skills vs projects consistency
        skills = {s.get("name", "").lower() for s in (student.skills or [])}
        project_techs = set()
        for project in (student.projects or []):
            project_techs.update(t.lower() for t in project.get("tech_stack", []))
        
        # Skills should have some overlap with project tech stacks
        if skills and project_techs:
            overlap = skills & project_techs
            if len(overlap) / len(skills) < 0.3:
                score -= 15
                issues.append("Low overlap between skills and project tech stacks")
        
        # Check timeline consistency for internships
        internships = student.internships or []
        for i, internship in enumerate(internships):
            start = internship.get("start_date")
            end = internship.get("end_date")
            
            if start and end:
                try:
                    if start > end:
                        score -= 10
                        issues.append(f"Internship {i+1} has invalid dates")
                except:
                    pass
        
        # Check for duplicate entries
        if self._has_duplicates(student):
            score -= 15
            issues.append("Duplicate entries detected")
        
        return max(score, 0)
    
    def _calculate_verification_score(self, student: Student) -> float:
        """Score based on externally verifiable data."""
        score = 50  # Base score
        
        # Academic data is typically verified by college (assume verified)
        if student.cgpa:
            score += 25
        
        # Resume uploaded
        if student.resume_url:
            score += 15
        
        # Portfolio with working links
        if student.portfolio_url and self._is_valid_url(student.portfolio_url, "portfolio"):
            score += 10
        
        return min(score, 100)
    
    def _calculate_completeness_score(self, student: Student) -> float:
        """Score based on profile completeness."""
        return float(student.profile_completion or 0)
    
    def _is_valid_url(self, url: str, url_type: str) -> bool:
        """Check if URL is valid and from trusted domain."""
        if not url:
            return False
        
        try:
            parsed = urlparse(url)
            if not parsed.scheme in ["http", "https"]:
                return False
            if not parsed.netloc:
                return False
            
            return self._is_trusted_domain(url, url_type)
        except:
            return False
    
    def _is_trusted_domain(self, url: str, url_type: str) -> bool:
        """Check if URL is from a trusted domain."""
        if not url:
            return False
        
        try:
            parsed = urlparse(url)
            domain = parsed.netloc.lower()
            
            # Remove www. prefix
            if domain.startswith("www."):
                domain = domain[4:]
            
            trusted = self.TRUSTED_DOMAINS.get(url_type, [])
            return any(domain == td or domain.endswith("." + td) for td in trusted)
        except:
            return False
    
    def _has_duplicates(self, student: Student) -> bool:
        """Check for duplicate entries in student data."""
        # Check project titles
        projects = student.projects or []
        project_titles = [p.get("title", "").lower().strip() for p in projects]
        if len(project_titles) != len(set(project_titles)):
            return True
        
        # Check certification names
        certs = student.certifications or []
        cert_names = [c.get("name", "").lower().strip() for c in certs]
        if len(cert_names) != len(set(cert_names)):
            return True
        
        return False
    
    def _get_trust_level(self, score: float) -> str:
        """Convert numeric score to trust level."""
        if score >= 80:
            return "High"
        elif score >= 60:
            return "Medium"
        else:
            return "Low"
    
    async def update_student_trust_score(self, student: Student) -> Decimal:
        """
        Calculate and update student's trust score.
        
        Args:
            student: Student instance
        
        Returns:
            Updated trust score
        """
        result = self.calculate_trust_score(student)
        student.trust_score = result["overall"]
        student.credibility_breakdown = result["breakdown"]
        return result["overall"]


# Singleton instance
credibility_service = CredibilityService()
