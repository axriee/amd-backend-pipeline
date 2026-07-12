import re

with open('firestore.rules', 'r') as f:
    content = f.read()

content = content.replace("return request.auth != null && request.auth.token.email_verified == true;", "return request.auth != null;")

with open('firestore.rules', 'w') as f:
    f.write(content)
