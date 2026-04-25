import requests

url = 'http://127.0.0.1:8000/predict'
file_path = 'test_wav.wav'

with open(file_path, 'rb') as f:
    files = {'file': (file_path, f, 'audio/wav')}
    response = requests.post(url, files=files)

print("Status Code:", response.status_code)
print("Response JSON:", response.json())
