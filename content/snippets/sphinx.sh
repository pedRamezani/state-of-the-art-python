sphinx-quickstart --quiet --project Handbook --author Ada docs > /dev/null
sphinx-build --quiet docs site
ls site/*.html
