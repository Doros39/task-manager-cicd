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
        stage('Wdrozenie aplikacji (Deploy)') {
            steps {
                echo 'Wdrażanie stosu aplikacji z bazą PostgreSQL...'
                sh 'docker rm -f trello-backend trello-frontend || true'
                sh 'docker compose -p task-manager up -d'
            }
        }
    }
    post {
        success {
            slackSend(color: 'good', message: "✅ Wdrożenie udane! Projekt: ${env.JOB_NAME}, Budowa nr: #${env.BUILD_NUMBER}. Frontend: http://192.168.1.25:3000 | API: http://192.168.1.25:5000/api/health")
        }
        failure {
            slackSend(color: 'danger', message: "❌ Błąd wdrożenia! Projekt: ${env.JOB_NAME}, Budowa nr: #${env.BUILD_NUMBER}. Sprawdź logi w Jenkinsie.")
        }
    }
}