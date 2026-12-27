.PHONY: install
install: ## Install the virtual environment and install the pre-commit hooks
	@echo "🚀 Creating virtual environment using uv"
	@uv sync
	@uv run pre-commit install

.PHONY: check
check: ## Run code quality tools.
	@echo "🚀 Checking lock file consistency with 'pyproject.toml'"
	@uv lock --locked
	@echo "🚀 Linting code: Running pre-commit"
	@uv run pre-commit run -a
	@echo "🚀 Static type checking: Running ty"
	@uv run ty check
	@echo "🚀 Checking for obsolete dependencies: Running deptry"
	@uv run deptry src

.PHONY: test
test: ## Test the code with pytest
	@echo "🚀 Testing code: Running pytest"
	@uv run python -m pytest --cov --cov-report=term-missing

.PHONY: build
build: clean-build ## Build wheel file
	@echo "🚀 Creating wheel file"
	@uvx --from build pyproject-build --installer uv

.PHONY: clean-build
clean-build: ## Clean build artifacts
	@echo "🚀 Removing build artifacts"
	@uv run python -c "import shutil; import os; shutil.rmtree('dist') if os.path.exists('dist') else None"

.PHONY: docs-test
docs-test: ## Test if documentation can be built without warnings or errors
	@uv run zensical build -s

.PHONY: docs
docs: ## Build and serve the documentation
	@uv run zensical serve

# Set PATH so that Node.js 22.17 or newer comes first.
.PHONY: web-install
web-install: ## Install the website's dependencies
	@cd web && npm ci

.PHONY: refresh
refresh: ## Fetch the latest numbers from PyPI and GitHub
	@uv run sota refresh

.PHONY: content-check
content-check: ## Validate the content and run every snippet
	@uv run sota check

.PHONY: web
web: ## Serve the website with live reload
	@cd web && npm run data && npm run dev

.PHONY: web-check
web-check: ## Lint, type-check and unit-test the website
	@cd web && npm run data && npm run format:check && npm run check && npm run lint && npm test

.PHONY: web-e2e
web-e2e: ## Test the built website in a real browser
	@cd web && npm run data && npm run test:e2e

.PHONY: help
help:
	@uv run python -c "import re; \
	[[print(f'\033[36m{m[0]:<20}\033[0m {m[1]}') for m in re.findall(r'^([a-zA-Z_-]+):.*?## (.*)$$', open(makefile).read(), re.M)] for makefile in ('$(MAKEFILE_LIST)').strip().split()]"

.DEFAULT_GOAL := help
