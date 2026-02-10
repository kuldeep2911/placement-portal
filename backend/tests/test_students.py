import pytest
from app.models.user import User, UserRole

# Mock admin user
mock_admin_user = User(
    id="test-admin-id", 
    email="admin@test.com", 
    role=UserRole.ADMIN,
    is_active=True
)

@pytest.mark.asyncio
async def test_get_students_pagination_structure(client):
    """
    Test that the /admin/students endpoint returns the correct structure
    { total: int, items: list }
    """
    # Override admin auth
    from app.core.auth import get_admin_user
    from app.main import app
    
    app.dependency_overrides[get_admin_user] = lambda: mock_admin_user
    
    try:
        response = await client.get("/api/admin/students?skip=0&limit=5")
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "total" in data, "Response should contain 'total' count"
        assert "items" in data, "Response should contain 'items' list"
        assert isinstance(data["total"], int)
        assert isinstance(data["items"], list)
        
        # If there are items, verify item structure
        if len(data["items"]) > 0:
            student = data["items"][0]
            assert "id" in student
            assert "name" in student
            assert "registration_number" in student
            
    finally:
        # Cleanup override
        del app.dependency_overrides[get_admin_user]

@pytest.mark.asyncio
async def test_get_students_search(client):
    """
    Test search functionality
    """
    # Override admin auth
    from app.core.auth import get_admin_user
    from app.main import app
    
    app.dependency_overrides[get_admin_user] = lambda: mock_admin_user
    
    try:
        # 1. Search for something unlikely to exist
        response = await client.get("/api/admin/students?search=NONEXISTENT_STUDENT_XYZ")
        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 0
        assert len(data["items"]) == 0
        
    finally:
        del app.dependency_overrides[get_admin_user]
