<template>
  <div class="admin-container">
    <div class="card admin-card">
      <div class="card-header">
        <span class="icon">⚙️</span>
        <h2>内容管理</h2>
      </div>

      <div class="tabs">
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'secrets' }"
          @click="activeTab = 'secrets'"
        >
          秘密管理
        </button>
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'replies' }"
          @click="activeTab = 'replies'"
        >
          回复管理
        </button>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <div v-else-if="activeTab === 'secrets'">
        <div v-if="secrets.length === 0" class="empty-state">
          <span class="empty-icon">📭</span>
          <p>暂无秘密</p>
        </div>
        <div v-else class="list-container">
          <div v-for="secret in secrets" :key="secret.id" class="list-item">
            <div class="item-content">
              <p class="item-text">"{{ secret.content }}"</p>
              <div class="item-meta">
                <span class="meta-item">📅 {{ formatDate(secret.createdAt) }}</span>
                <span class="meta-item">💬 {{ secret.replyCount }} 条回复</span>
              </div>
            </div>
            <button
              class="btn btn-danger"
              @click="deleteSecret(secret.id)"
              :disabled="deletingId === secret.id"
            >
              <span v-if="deletingId === secret.id" class="btn-spinner"></span>
              <span v-else>🗑️ 删除</span>
            </button>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'replies'">
        <div v-if="replies.length === 0" class="empty-state">
          <span class="empty-icon">📭</span>
          <p>暂无回复</p>
        </div>
        <div v-else class="list-container">
          <div v-for="reply in replies" :key="reply.id" class="list-item">
            <div class="item-content">
              <p class="item-text">"{{ reply.content }}"</p>
              <div class="item-meta">
                <span class="meta-item">📅 {{ formatDate(reply.createdAt) }}</span>
              </div>
              <div class="secret-ref">
                <span class="ref-label">对应秘密：</span>
                <span class="ref-text">{{ reply.secretContent }}</span>
              </div>
            </div>
            <button
              class="btn btn-danger"
              @click="deleteReply(reply.id)"
              :disabled="deletingId === reply.id"
            >
              <span v-if="deletingId === reply.id" class="btn-spinner"></span>
              <span v-else>🗑️ 删除</span>
            </button>
          </div>
        </div>
      </div>

      <div v-if="message" class="message" :class="messageType">
        {{ message }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'

const activeTab = ref('secrets')
const loading = ref(false)
const secrets = ref([])
const replies = ref([])
const deletingId = ref(null)
const message = ref('')
const messageType = ref('success')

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

function showMessage(text, type = 'success') {
  message.value = text
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

async function fetchSecrets() {
  try {
    const response = await fetch('/api/admin/secrets')
    const data = await response.json()
    if (data.success) {
      secrets.value = data.secrets
    }
  } catch (error) {
    console.error('获取秘密列表失败:', error)
  }
}

async function fetchReplies() {
  try {
    const response = await fetch('/api/admin/replies')
    const data = await response.json()
    if (data.success) {
      replies.value = data.replies
    }
  } catch (error) {
    console.error('获取回复列表失败:', error)
  }
}

async function deleteSecret(id) {
  if (!confirm('确定要将这个秘密移入回收站吗？')) return

  deletingId.value = id
  try {
    const response = await fetch(`/api/admin/secrets/${id}`, {
      method: 'DELETE'
    })
    const data = await response.json()
    if (response.ok) {
      showMessage('秘密已移入回收站', 'success')
      await fetchSecrets()
    } else {
      showMessage(data.error || '删除失败', 'error')
    }
  } catch (error) {
    console.error('删除秘密失败:', error)
    showMessage('删除失败，请稍后重试', 'error')
  } finally {
    deletingId.value = null
  }
}

async function deleteReply(id) {
  if (!confirm('确定要将这个回复移入回收站吗？')) return

  deletingId.value = id
  try {
    const response = await fetch(`/api/admin/replies/${id}`, {
      method: 'DELETE'
    })
    const data = await response.json()
    if (response.ok) {
      showMessage('回复已移入回收站', 'success')
      await fetchReplies()
    } else {
      showMessage(data.error || '删除失败', 'error')
    }
  } catch (error) {
    console.error('删除回复失败:', error)
    showMessage('删除失败，请稍后重试', 'error')
  } finally {
    deletingId.value = null
  }
}

onMounted(async () => {
  loading.value = true
  await Promise.all([fetchSecrets(), fetchReplies()])
  loading.value = false
})
</script>

<style scoped>
.admin-container {
  width: 100%;
  max-width: 900px;
}

.admin-card {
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

.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  border-bottom: 2px solid #eee;
  padding-bottom: 0;
}

.tab-btn {
  padding: 12px 24px;
  background: none;
  border: none;
  font-size: 16px;
  color: #666;
  cursor: pointer;
  position: relative;
  bottom: -2px;
  transition: all 0.3s ease;
  border-bottom: 2px solid transparent;
  font-weight: 500;
}

.tab-btn:hover {
  color: #333;
}

.tab-btn.active {
  color: #667eea;
  border-bottom-color: #667eea;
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
  padding: 60px 20px;
}

.empty-icon {
  font-size: 64px;
  display: block;
  margin-bottom: 20px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
}

.list-container {
  display: flex;
  flex-direction: column;
  gap: 15px;
  max-height: 600px;
  overflow-y: auto;
  padding-right: 10px;
}

.list-item {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  padding: 20px;
  background: #fafafa;
  border-radius: 12px;
  border: 1px solid #eee;
  transition: all 0.3s ease;
}

.list-item:hover {
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-text {
  font-size: 15px;
  line-height: 1.7;
  color: #333;
  margin-bottom: 10px;
}

.item-meta {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.meta-item {
  font-size: 13px;
  color: #888;
}

.secret-ref {
  margin-top: 12px;
  padding: 12px;
  background: #f0f0f5;
  border-radius: 8px;
  border-left: 3px solid #667eea;
}

.ref-label {
  font-size: 12px;
  color: #667eea;
  font-weight: 500;
}

.ref-text {
  font-size: 13px;
  color: #666;
  font-style: italic;
}

.btn-danger {
  background: #fee2e2;
  color: #dc2626;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;
  font-weight: 500;
}

.btn-danger:hover {
  background: #fecaca;
  transform: translateY(-1px);
}

.btn-danger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(220, 38, 38, 0.3);
  border-top-color: #dc2626;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

.message {
  margin-top: 20px;
  padding: 14px 20px;
  border-radius: 10px;
  font-size: 14px;
  text-align: center;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.message.success {
  background: #dcfce7;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.message.error {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
</style>
