build-dev:
# 	docker compose up app-dev --build
	docker build --platform=linux/amd64 --target development --tag rights-registry-x-api:dev .

build-debug:
	docker build --platform=linux/amd64 --target development --no-cache --progress=plain --tag rights-registry-x-api:dev .

build-prod:
	docker build --platform=linux/amd64 --target production --tag rights-registry-x-api .

run-dev:
	docker compose run --build --rm app-dev
# 	docker compose -f docker-compose.yaml run -p 3002:3000 --rm api

login:
	aws ecr get-login-password --profile lat --region eu-west-3 | docker login --username AWS --password-stdin 572551389279.dkr.ecr.eu-west-3.amazonaws.com

push: build-prod
	docker tag rights-registry-x-api:latest 572551389279.dkr.ecr.eu-west-3.amazonaws.com/rights-registry-x-api:develop
	docker push 572551389279.dkr.ecr.eu-west-3.amazonaws.com/rights-registry-x-api:develop
	kubectl rollout restart deployment rights-registry-x-api-deployment -n dev

push-prod:
	docker tag rights-registry-x-api:latest 572551389279.dkr.ecr.eu-west-3.amazonaws.com/rights-registry-x-api:latest
	docker push 572551389279.dkr.ecr.eu-west-3.amazonaws.com/rights-registry-x-api:latest