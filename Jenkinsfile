pipeline {
    agent any

    stages {
        stage('Budowa obrazu Backend') {
            steps {
                dir('backend') {
                    sh "docker build -t trello-clone-backend:latest -t trello-clone-backend:${env.BUILD_NUMBER} ."
                }
            }
        }

        stage('Budowa obrazu Frontend') {
            steps {
                dir('frontend') {
                    sh "docker build -t trello-clone-frontend:latest -t trello-clone-frontend:${env.BUILD_NUMBER} ."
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

        stage('Wdrozenie na klaster (Docker Swarm)') {
            steps {
                echo "Wdrazanie wersji #${env.BUILD_NUMBER} na klaster Docker Swarm..."
                sh "IMAGE_TAG=${env.BUILD_NUMBER} docker stack deploy --resolve-image never -c docker-stack.yml taskflow"
            }
        }

        stage('Testy E2E (Cypress)') {
            steps {
                echo 'Oczekiwanie na gotowosc replik po Rolling Update...'
                sh 'sleep 15'
                dir('e2e') {
                    sh 'docker build -t trello-clone-e2e:latest .'
                }
                echo 'Uruchamianie testow End-to-End w przegladarce headless...'
                sh 'docker run --rm --network host --shm-size=512m trello-clone-e2e:latest'
            }
        }
    }

    post {
        success {
            slackSend(color: 'good', message: "✅ Pełny pipeline CI/CD zakończony sukcesem! Projekt: ${env.JOB_NAME} (#${env.BUILD_NUMBER}). Jest: OK | Trivy: OK | Swarm: OK | Cypress E2E: OK")
        }
        failure {
            slackSend(color: 'danger', message: "❌ Błąd w pipeline! Projekt: ${env.JOB_NAME} (#${env.BUILD_NUMBER}). Sprawdź logi w Jenkinsie.")
        }
    }
}
