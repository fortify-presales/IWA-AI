pipeline {
    agent any

    tools {
        nodejs 'NodeJS-20'
    }

    // Jenkins agents must have PowerShell 7 available as `pwsh` for scan stages.
    environment {
        APP_NAME = 'iwa-ai'
        FOD_URL = 'https://ams.fortify.com'
    }

    stages {
        stage('Checkout') {
            steps { checkout scm }
        }

        stage('Install') {
            steps { sh 'npm ci' }
        }

        stage('Build') {
            steps { sh 'npm run build' }
        }

        stage('Test') {
            steps { sh 'npm test' }
        }

        stage('Fortify ScanCentral SAST') {
            when { branch 'main' }
            steps {
                withCredentials([string(credentialsId: 'SC_SAST_TOKEN', variable: 'SC_SAST_TOKEN')]) {
                    sh 'pwsh -NoLogo -NoProfile -File ./bin/scancentral-sast-scan.ps1'
                }
            }
        }

        stage('Debricked SCA') {
            when { branch 'main' }
            steps {
                withCredentials([string(credentialsId: 'DEBRICKED_TOKEN', variable: 'DEBRICKED_TOKEN')]) {
                    sh 'pwsh -NoLogo -NoProfile -File ./bin/debricked-scan.ps1'
                }
            }
        }

        stage('Docker Build') {
            steps { sh 'docker build -t ${APP_NAME}:${BUILD_NUMBER} .' }
        }
    }

    post {
        always {
            junit allowEmptyResults: true, testResults: 'packages/api/test-results/*.xml'
        }
    }
}
