pipeline {
    agent any

    stages {
        stage('Budowa obrazu Backend') {
            steps {
                dir('backend') {
                    sh 'docker build -t trello-clone-backend:latest .'
                }
            }
        }

        stage('Budowa obrazu Frontend') {
            steps {
                dir('frontend') {
                    sh 'docker build -t trello-clone-frontend:latest .'
                }
            }
        }

        stage('Testy jednostkowe (Jest)') {
            steps {
                echo 'Uruchamianie testow jednostkowych API w kontenerze...'
                sh 'docker run --rm trello-clone-backend:latest npm test'
            }
        }

        stage('Audyt zaleznosci (npm audit)') {
            steps {
                echo 'Audyt paczek produkcyjnych Backend...'
                sh 'docker run --rm trello-clone-backend:latest npm audit --omit=dev --audit-level=high || true'

                echo 'Audyt paczek produkcyjnych Frontend...'
                dir('frontend') {
                    sh 'docker build --target build -t trello-clone-frontend-build:latest .'
                    sh 'docker run --rm trello-clone-frontend-build:latest npm audit --omit=dev --audit-level=high || true'
                }
            }
        }

        stage('Skanowanie obrazow (Trivy)') {
            steps {
                echo 'Skanowanie obrazu Backend pod katem luk CVE...'
                sh '''
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:latest image \
                      --severity HIGH,CRITICAL \
                      --exit-code 0 \
                      trello-clone-backend:latest
                '''

                echo 'Skanowanie obrazu Frontend pod katem luk CVE...'
                sh '''
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:latest image \
                      --severity HIGH,CRITICAL \
                      --exit-code 0 \
                      trello-clone-frontend:latest
                '''
            }
        }

        stage('Wdrozenie aplikacji (Deploy)') {
            steps {
                echo 'Wdrazanie stosu aplikacji z baza PostgreSQL...'
                sh 'docker rm -f trello-backend trello-frontend || true'
                sh 'docker compose -p task-manager up -d'
            }
        }
    }

    post {
        success {
            slackSend(color: 'good', message: "✅ Pipeline DevSecOps zakończony sukcesem! Projekt: ${env.JOB_NAME} (#${env.BUILD_NUMBER}). Testy Jest: OK | Skanowanie Trivy i npm audit zakończone.")
        }
        failure {
            slackSend(color: 'danger', message: "❌ Błąd w pipeline! Projekt: ${env.JOB_NAME} (#${env.BUILD_NUMBER}). Sprawdź testy lub logi w Jenkinsie.")
        }
    }
}
