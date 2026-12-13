pipeline {
    agent any

    stages {
        stage('Build Backend') {
            steps {
                dir('backend') {
                    sh 'docker build -t taskflow-bench-backend:latest .'
                }
            }
        }

        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    sh 'docker build -t taskflow-bench-frontend:latest .'
                }
            }
        }

        stage('Unit Tests (Jest)') {
            steps {
                sh 'docker run --rm taskflow-bench-backend:latest npm test'
            }
        }

        stage('Dependency Audit (npm audit)') {
            steps {
                sh 'docker run --rm taskflow-bench-backend:latest npm audit --omit=dev --audit-level=high || true'
                dir('frontend') {
                    sh 'docker build --target build -t taskflow-bench-frontend-build:latest .'
                    sh 'docker run --rm taskflow-bench-frontend-build:latest npm audit --omit=dev --audit-level=high || true'
                }
            }
        }

        stage('Security Scan (Trivy)') {
            steps {
                sh '''
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:latest image \
                      --severity HIGH,CRITICAL \
                      --scanners vuln \
                      --exit-code 0 \
                      taskflow-bench-backend:latest
                '''
                sh '''
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:latest image \
                      --severity HIGH,CRITICAL \
                      --scanners vuln \
                      --exit-code 0 \
                      taskflow-bench-frontend:latest
                '''
            }
        }
    }
}
