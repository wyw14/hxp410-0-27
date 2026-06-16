<template>
  <div class="recycle-container">
    <div class="card recycle-card">
      <div class="card-header">
        <span class="icon">🗑️</span>
        <h2>内容回收站</h2>
        <p class="subtitle">删除的内容会保存在这里，你可以选择恢复或彻底删除</p>
      </div>

      <div v-if="items.length > 0" class="header-actions">
        <div class="stats">
          <span class="stat-item">
          <span class="stat-icon">📄</span>
            共 {{ items.length }} 项
        </span>
          <span class="stat-item">
          <span class="stat-icon">💭</span>
            秘密 {{ secretCount }} 条
        </span>
          <span class="stat-item">
          <span class="stat-icon">💬</span>
            回复 {{ replyCount }} 条
        </span>
        </div>
        <button class="btn btn-danger-clear" @click="clearAll" :disabled="processing">
          <span v-if="processing" class="btn-spinner"></span>
          <span v-else>🧹 清空回收站</span>
        </button>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <div v-else-if="items.length === 0" class="empty-state">
        <span class="empty-icon">✨</span>
        <p>回收站是空的</p>
        <p class="empty-hint">删除的内容会出现在这里</p>
      </div>

      <div v-else class="list-container">
        <div v-for="item in items" :key="item.id" class="list-item" :class="item.type">
          <div class="item-header">
            <span class="type-badge" :class="item.type">
              {{ item.type === 'secret' ? '💭 秘密' : '💬 回复' }}
            </span>
            <span class="source-badge">
              📍 {{ item.source }}</span>
          </div>
          <div class="item-content">
            <p class="item-text">"{{ item.content }}"</p>
            <div v-if="item.type === 'reply' && item.secretContent" class="secret-ref">
              <span class="ref-label">对应秘密：</span>
              <span class="ref-text">{{ item.secretContent }}</span>
            </div>
          </div>
          <div class="item-meta">
            <span class="meta-item">🕐 删除时间：{{ formatDate(item.deletedAt) }}</span>
          </div>
          <div class="item-actions">
            <button
              class="btn btn-restore"
              @click="restoreItem(item.id)"
              :disabled="actionId === item.id && actionType === 'restore'"
            >
              <span v-if="actionId === item.id && actionType === 'restore'" class="btn-spinner"></span>
              <span v-else>↩️ 恢复</span>
            </button>
            <button
              class="btn btn-delete-permanent"
              @click="deletePermanent(item.id)"
              :disabled="actionId === item.id && actionType === 'delete'"
            >
              <span v-if="actionId === item.id && actionType === 'delete'" class="btn-spinner"></span>
              <span v-else>❌ 彻底删除</span>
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
import { ref, computed, onMounted } from 'vue'

const items = ref([])
const loading = ref(false)
const actionId = ref(null)
const actionType = ref('')
const processing = ref(false)
const message = ref('')
const messageType = ref('success')

const secretCount = computed(() => items.value.filter(i => i.type === 'secret').length)
const replyCount = computed(() => items.value.filter(i => i.type === 'reply').length)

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

async function fetchRecycle() {
  loading.value = true
  try {
    const response = await fetch('/api/recycle')
    const data = await response.json()
    if (data.success) {
      items.value = data.items
    }
  } catch (error) {
    console.error('获取回收站失败:', error)
  } finally {
    loading.value = false
  }
}

async function restoreItem(id) {
  actionId.value = id
  actionType.value = 'restore'
  try {
    const response = await fetch(`/api/recycle/${id}/restore`, {
      method: 'POST'
    })
    const data = await response.json()
    if (response.ok) {
      showMessage('恢复成功', 'success')
      await fetchRecycle()
    } else {
      showMessage(data.error || '恢复失败', 'error')
    }
  } catch (error) {
    console.error('恢复失败:', error)
    showMessage('恢复失败，请稍后重试', 'error')
  } finally {
    actionId.value = null
    actionType.value = ''
  }
}

async function deletePermanent(id) {
  if (!confirm('确定要彻底删除吗？此操作不可恢复！')) return

  actionId.value = id
  actionType.value = 'delete'
  try {
    const response = await fetch(`/api/recycle/${id}`, {
      method: 'DELETE'
    })
    const data = await response.json()
    if (response.ok) {
      showMessage('已彻底删除', 'success')
      await fetchRecycle()
    } else {
      showMessage(data.error || '删除失败', 'error')
    }
  } catch (error) {
    console.error('删除失败:', error)
    showMessage('删除失败，请稍后重试', 'error')
  } finally {
    actionId.value = null
    actionType.value = ''
  }
}

async function clearAll() {
  if (!confirm('确定要清空回收站吗？所有内容将不可恢复！')) return

  processing.value = true
  try {
    const response = await fetch('/api/recycle', {
      method: 'DELETE'
    })
    const data = await response.json()
    if (response.ok) {
      showMessage('回收站已清空', 'success')
      await fetchRecycle()
    } else {
      showMessage(data.error || '清空失败', 'error')
    }
  } catch (error) {
    console.error('清空失败:', error)
    showMessage('清空失败，请稍后重试', 'error')
  } finally {
    processing.value = false
  }
}

onMounted(() => {
  fetchRecycle()
})
</script>

<style scoped>
.recycle-container {
  width: 100%;
  max-width: 900px;
}

.recycle-card {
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

.subtitle {
  color: #666;
  font-size: 14px;
  margin-top: 8px;
}

.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  flex-wrap: wrap;
  gap: 15px;
}

.stats {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.stat-item {
  padding: 8px 16px;
  background: #f0f0f5;
  border-radius: 20px;
  font-size: 13px;
  color: #555;
}

.stat-icon {
  margin-right: 6px;
}

.btn-danger-clear {
  background: #fee2e2;
  color: #dc2626;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
}

.btn-danger-clear:hover {
  background: #fecaca;
  transform: translateY(-1px);
}

.btn-danger-clear:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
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
  margin-bottom: 15px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
}

.empty-hint {
  font-size: 13px;
  color: #999;
  margin-top: 8px;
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
  padding: 20px;
  background: #fafafa;
  border-radius: 12px;
  border: 1px solid #eee;
  border-left: 4px solid #ccc;
  transition: all 0.3s ease;
}

.list-item.secret {
  border-left-color: #667eea;
}

.list-item.reply {
  border-left-color: #f59e0b;
}

.list-item:hover {
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
}

.item-header {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.type-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.type-badge.secret {
  background: #e0e7ff;
  color: #4338ca;
}

.type-badge.reply {
  background: #fef3c7;
  color: #92400e;
}

.source-badge {
  padding: 4px 12px;
  background: #f0f0f5;
  border-radius: 12px;
  font-size: 12px;
  color: #666;
}

.item-content {
  margin-bottom: 12px;
}

.item-text {
  font-size: 15px;
  line-height: 1.7;
  color: #333;
}

.secret-ref {
  margin-top: 12px;
  padding: 10px 12px;
  background: #f0f0f5;
  border-radius: 8px;
  border-left: 3px solid #f59e0b;
}

.ref-label {
  font-size: 12px;
  color: #92400e;
  font-weight: 500;
}

.ref-text {
  font-size: 13px;
  color: #666;
  font-style: italic;
}

.item-meta {
  margin-bottom: 15px;
}

.meta-item {
  font-size: 13px;
  color: #888;
}

.item-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-restore {
  background: #dcfce7;
  color: #166534;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
}

.btn-restore:hover {
  background: #bbf7d0;
  transform: translateY(-1px);
}

.btn-restore:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.btn-delete-permanent {
  background: #fee2e2;
  color: #dc2626;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
}

.btn-delete-permanent:hover {
  background: #fecaca;
  transform: translateY(-1px);
}

.btn-delete-permanent:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.btn-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(22, 101, 52, 0.3);
  border-top-color: #166534;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

.btn-delete-permanent .btn-spinner {
  border-color: rgba(220, 38, 38, 0.3);
  border-top-color: #dc2626;
}

.btn-danger-clear .btn-spinner {
  border-color: rgba(220, 38, 38, 0.3);
  border-top-color: #dc2626;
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
