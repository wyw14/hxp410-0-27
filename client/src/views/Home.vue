<template>
  <div class="home-container">
    <div class="card secret-card">
      <div class="card-header">
        <span class="icon">💫</span>
        <h2>今日被宽恕的秘密</h2>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>正在寻找一段温暖的秘密...</p>
      </div>

      <div v-else-if="!hasSecret" class="empty-state">
        <span class="empty-icon">🌸</span>
        <p>{{ message }}</p>
        <button class="btn btn-primary" @click="goToConfess">
          分享第一个秘密
        </button>
      </div>

      <transition name="fade" v-else>
        <div class="secret-content" :key="secret?.id">
          <p class="secret-text">"{{ secret.content }}"</p>
          <div class="secret-footer">
            <span class="status-badge">{{ secret.status }}</span>
            <div class="footer-actions">
              <button class="btn btn-link" @click="toggleReplies">
                {{ showReplies ? '收起回复' : `查看回复 (${secret.replyCount})` }}
              </button>
              <button class="btn btn-secondary refresh-btn" @click="fetchRandomSecret">
                🔄 换一个
              </button>
            </div>
          </div>

          <div v-if="showReplies" class="replies-section">
            <div class="replies-header">
              <h3>💬 温暖的回复</h3>
            </div>

            <div v-if="loadingReplies" class="replies-loading">
              <div class="mini-spinner"></div>
              <span>加载回复中...</span>
            </div>

            <div v-else-if="replies.length === 0" class="no-replies">
              <p>还没有回复，来送上第一份温暖吧</p>
            </div>

            <div v-else class="replies-list">
              <div v-for="reply in replies" :key="reply.id" class="reply-item">
                <p class="reply-content">"{{ reply.content }}"</p>
                <span class="reply-time">{{ formatDate(reply.createdAt) }}</span>
              </div>
            </div>

            <div class="reply-form">
              <textarea
                v-model="replyContent"
                class="reply-input"
                placeholder="写下你想说的话，传递一份温暖..."
                rows="3"
                :disabled="submittingReply"
              ></textarea>
              <div class="reply-form-actions">
                <span class="char-count">{{ replyContent.length }} / 300</span>
                <button
                  class="btn btn-primary reply-submit"
                  @click="submitReply"
                  :disabled="submittingReply || !replyContent.trim() || replyContent.length > 300"
                >
                  <span v-if="submittingReply">
                    <span class="btn-spinner"></span>
                    提交中...
                  </span>
                  <span v-else>
                    💜 发送回复
                  </span>
                </button>
              </div>
            </div>

            <div v-if="replyError" class="error-message">
              {{ replyError }}
            </div>
          </div>
        </div>
      </transition>

      <div class="card-actions">
        <button class="btn btn-primary" @click="goToConfess">
          我也想倾诉
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(true)
const hasSecret = ref(false)
const secret = ref(null)
const message = ref('')
const showReplies = ref(false)
const replies = ref([])
const loadingReplies = ref(false)
const replyContent = ref('')
const submittingReply = ref(false)
const replyError = ref('')

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

async function fetchRandomSecret() {
  loading.value = true
  showReplies.value = false
  replies.value = []
  replyContent.value = ''
  replyError.value = ''
  try {
    const response = await fetch('/api/secrets/random')
    const data = await response.json()
    hasSecret.value = data.hasSecret
    secret.value = data.secret
    message.value = data.message
  } catch (error) {
    console.error('获取秘密失败:', error)
    hasSecret.value = false
    message.value = '暂时无法连接到服务器'
  } finally {
    loading.value = false
  }
}

async function toggleReplies() {
  showReplies.value = !showReplies.value
  if (showReplies.value && secret.value) {
    await fetchReplies()
  }
}

async function fetchReplies() {
  loadingReplies.value = true
  try {
    const response = await fetch(`/api/secrets/${secret.value.id}/replies`)
    const data = await response.json()
    if (data.success) {
      replies.value = data.replies
    }
  } catch (error) {
    console.error('获取回复失败:', error)
  } finally {
    loadingReplies.value = false
  }
}

async function submitReply() {
  if (!replyContent.value.trim()) {
    replyError.value = '请输入回复内容'
    return
  }

  if (replyContent.value.length > 300) {
    replyError.value = '回复不能超过300字'
    return
  }

  submittingReply.value = true
  replyError.value = ''

  try {
    const response = await fetch(`/api/secrets/${secret.value.id}/replies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: replyContent.value
      })
    })

    const data = await response.json()

    if (response.ok) {
      replyContent.value = ''
      if (secret.value) {
        secret.value.replyCount = (secret.value.replyCount || 0) + 1
      }
      await fetchReplies()
    } else {
      replyError.value = data.error || '回复失败，请稍后重试'
    }
  } catch (err) {
    console.error('回复失败:', err)
    replyError.value = '无法连接到服务器，请稍后重试'
  } finally {
    submittingReply.value = false
  }
}

function goToConfess() {
  router.push('/confess')
}

onMounted(() => {
  fetchRandomSecret()
})
</script>

<style scoped>
.home-container {
  width: 100%;
  max-width: 650px;
}

.secret-card {
  animation: slideUp 0.6s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  text-align: center;
  margin-bottom: 30px;
}

.icon {
  font-size: 48px;
  display: block;
  margin-bottom: 10px;
}

.card-header h2 {
  color: #333;
  font-size: 24px;
  font-weight: 600;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(102, 126, 234, 0.3);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 64px;
  display: block;
  margin-bottom: 20px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
  margin-bottom: 30px;
}

.secret-content {
  padding: 20px 0;
}

.secret-text {
  font-size: 20px;
  line-height: 1.8;
  color: #333;
  font-style: italic;
  text-align: center;
  margin-bottom: 30px;
  padding: 0 10px;
}

.secret-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
}

.footer-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.status-badge {
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
  color: #2d5a4a;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.btn-link {
  background: none;
  border: none;
  color: #667eea;
  padding: 8px 12px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 8px;
}

.btn-link:hover {
  background: rgba(102, 126, 234, 0.1);
}

.refresh-btn {
  padding: 8px 20px;
  font-size: 14px;
  color: #666;
  background: #f0f0f0;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.refresh-btn:hover {
  background: #e0e0e0;
  transform: translateY(-1px);
}

.replies-section {
  margin-top: 30px;
  padding-top: 25px;
  border-top: 1px solid #eee;
  animation: fadeIn 0.4s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.replies-header h3 {
  font-size: 16px;
  color: #555;
  margin-bottom: 15px;
}

.replies-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: #888;
  font-size: 14px;
}

.mini-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(102, 126, 234, 0.3);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.no-replies {
  text-align: center;
  padding: 20px;
  color: #999;
  font-size: 14px;
}

.replies-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.reply-item {
  padding: 15px;
  background: #f8f9ff;
  border-radius: 12px;
  border-left: 3px solid #667eea;
}

.reply-content {
  font-size: 14px;
  line-height: 1.7;
  color: #444;
  margin-bottom: 8px;
}

.reply-time {
  font-size: 12px;
  color: #999;
}

.reply-form {
  margin-top: 20px;
}

.reply-input {
  width: 100%;
  padding: 15px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  transition: all 0.3s ease;
  line-height: 1.6;
  background: #fafafa;
}

.reply-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.reply-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.reply-input::placeholder {
  color: #aaa;
}

.reply-form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}

.char-count {
  font-size: 12px;
  color: #999;
}

.reply-submit {
  padding: 10px 24px;
  font-size: 14px;
}

.error-message {
  background: #fef2f2;
  color: #dc2626;
  padding: 10px 16px;
  border-radius: 8px;
  margin-top: 12px;
  font-size: 13px;
  border-left: 3px solid #dc2626;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

.card-actions {
  margin-top: 40px;
  text-align: center;
  padding-top: 30px;
  border-top: 1px solid #eee;
}
</style>
