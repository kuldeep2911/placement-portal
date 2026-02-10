# Load Testing Guide

This guide explains how to run load tests for the Student Portal using `locust`.

## Prerequisites
- Python 3.9+
- Activated virtual environment (`venv`)
- Installed dependencies: `pip install locust`

## 1. Generate Test Data
Before running the load test, you need to populate the database with test students.

```bash
# In backend directory
python create_load_test_data.py
```
*Note: This script creates 100 students (`load_student_0@test.com` ...).*

## 2. Fix Data Consistency (Important)
Ensure all JSONB fields and nullable booleans are properly initialized to avoid Pydantic validation errors.

```bash
python fix_nulls.py
```

## 3. Run Load Test
Run `locust` in headless mode.

```bash
locust -f locustfile.py --headless -u 50 -r 5 --run-time 30s --host http://localhost:8000 --csv=load_test_results
```

### Parameters:
- `-u 50`: 50 concurrent users.
- `-r 5`: Spawn 5 users per second.
- `--run-time 30s`: Duration of test.
- `--host`: Target server URL.

## 4. Analyze Results
Check the generated CSV files:
- `load_test_results_stats.csv`: Aggregate statistics.
- `load_test_results_failures.csv`: Detailed failure logs (should be empty).
