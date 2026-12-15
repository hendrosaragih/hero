pipeline {
  agent any
  options { timestamps(); disableConcurrentBuilds(); buildDiscarder(logRotator(numToKeepStr: '20')) }
  triggers { pollSCM('H/2 * * * *') }   // Jenkins lokal tidak bisa terima webhook; ganti ke webhook bila Jenkins sudah publik
  environment {
    REGISTRY      = 'ghcr.io/hendrosaragih'
    IMAGE         = "${REGISTRY}/platform-web"
    STACK         = 'platform'
    EXTRA_COMPOSE = '-c stack-pin-desktop.yml'   // kosongkan bila tes overlay lintas node sudah lolos
  }
  stages {
    stage('Login ghcr') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'ghcr-cred', usernameVariable: 'G_USER', passwordVariable: 'G_PASS')]) {
          sh 'echo "$G_PASS" | docker login ghcr.io -u "$G_USER" --password-stdin'
        }
      }
    }
    stage('Build') {
      steps {
        script { env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(7)}" }
        sh 'docker build --pull -t "$IMAGE:$IMAGE_TAG" -t "$IMAGE:latest" apps/web'
      }
    }
    stage('Push') {
      steps { sh 'docker push "$IMAGE:$IMAGE_TAG" && docker push "$IMAGE:latest"' }
    }
    stage('Deploy') {
      steps {
        dir('infra') {
          // Swarm config immutable: nama config ikut hash isi file, jadi perubahan gateway ter-deploy tanpa error
          sh '''
            export GATEWAY_CONF_VER=$(sha256sum nginx-gateway/default.conf | cut -c1-12)
            docker stack deploy -c stack-web.yml $EXTRA_COMPOSE --with-registry-auth "$STACK"
          '''
        }
      }
    }
  }
  post { always { sh 'docker logout ghcr.io || true' } }
}
