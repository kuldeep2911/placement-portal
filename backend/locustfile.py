from locust import HttpUser, task, between, events
import random

class StudentUser(HttpUser):
    wait_time = between(1, 4)  # Simulate think time between 1-4 seconds
    
    def on_start(self):
        """Login as a random student on start"""
        # Pick a random student from the 100 we created
        student_id = random.randint(0, 99)
        email = f"load_student_{student_id}@test.com"
        password = "password123"
        
        # Login
        response = self.client.post("/api/auth/login", data={
            "username": email, 
            "password": password
        })
        
        if response.status_code == 200:
            token = response.json()["access_token"]
            self.client.headers = {"Authorization": f"Bearer {token}"}
            self.user_email = email
        else:
            print(f"Failed to login as {email}: {response.text}")
            self.interrupt()  # Stop this user if login fails

    @task(3)
    def view_dashboard(self):
        """Load dashboard data (high frequency)"""
        self.client.get("/api/student/profile")
        self.client.get("/api/jobs/my-applications")

    @task(3)
    def browse_jobs(self):
        """Browse job listings (high frequency)"""
        self.client.get("/api/jobs")

    @task(1)
    def view_job_details(self):
        """Click into a specific job (medium frequency)"""
        # First get job list to find an ID (simulating flow)
        response = self.client.get("/api/jobs")
        if response.status_code == 200:
            jobs = response.json()
            if jobs:
                job = random.choice(jobs)
                self.client.get(f"/api/jobs/{job['id']}")

    # Note: We are NOT testing 'apply' repeatedly because we can't apply to the same job twice
    # and we only have a limited set of jobs/students. 
    # For a read-heavy load test (portal browsing), this is sufficient to test concurrency.
