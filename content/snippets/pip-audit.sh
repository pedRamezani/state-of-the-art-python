echo "jinja2==3.1.5" > requirements.txt
pip-audit --requirement requirements.txt --no-deps | uniq
