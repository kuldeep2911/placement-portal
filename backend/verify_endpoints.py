import httpx
import json

# Login as admin
login_url = "http://localhost:8000/api/auth/login"
data = {
    "username": "admin@muj.manipal.edu",
    "password": "Admin@123"
}

with httpx.Client() as client:
    response = client.post(login_url, data=data)
    print(f"Login status: {response.status_code}")

    if response.status_code == 200:
        token = response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Test Add Student
        # add_url = "http://localhost:8000/api/admin/students/add"
        # student_data = {
        #     "name": "Test Student",
        #     "email": "test.student@muj.manipal.edu",
        #     "registration_number": "219309999",
        #     "branch": "CSE",
        #     "course": "B.Tech",
        #     "mobile_number": "1234567890",
        #     "cgpa": "9.0"
        # }
        
        # # We need to cleanup first if it exists from previous run or handle error
        # add_res = client.post(add_url, json=student_data, headers=headers)
        # print(f"Add Student status: {add_res.status_code}")
        # print(add_res.text)
        
        # Test Template Download
        template_url = "http://localhost:8000/api/admin/students/template"
        temp_res = client.get(template_url, headers=headers)
        print(f"Download Template status: {temp_res.status_code}")
        print(f"Content Type: {temp_res.headers.get('content-type')}")
        print(f"File Size: {len(temp_res.content)} bytes")
    else:
        print("Login failed")
