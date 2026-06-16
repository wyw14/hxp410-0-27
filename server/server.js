const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 41127;

const DATA_DIR = path.join(__dirname, 'data');
const SECRETS_FILE = path.join(DATA_DIR, 'secrets.json');
const REPLIES_FILE = path.join(DATA_DIR, 'replies.json');
const RECYCLE_FILE = path.join(DATA_DIR, 'recycle.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(SECRETS_FILE)) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify([]));
}

if (!fs.existsSync(REPLIES_FILE)) {
  fs.writeFileSync(REPLIES_FILE, JSON.stringify([]));
}

if (!fs.existsSync(RECYCLE_FILE)) {
  fs.writeFileSync(RECYCLE_FILE, JSON.stringify([]));
}

app.use(cors());
app.use(express.json());

function readJSON(filePath) {
  const data = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(data);
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function readSecrets() {
  return readJSON(SECRETS_FILE);
}

function writeSecrets(secrets) {
  writeJSON(SECRETS_FILE, secrets);
}

function readReplies() {
  return readJSON(REPLIES_FILE);
}

function writeReplies(replies) {
  writeJSON(REPLIES_FILE, replies);
}

function readRecycle() {
  return readJSON(RECYCLE_FILE);
}

function writeRecycle(items) {
  writeJSON(RECYCLE_FILE, items);
}

app.post('/api/secrets', (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '秘密内容不能为空' });
    }

    const secrets = readSecrets();
    const newSecret = {
      id: uuidv4(),
      content: content.trim(),
      status: '已宽恕',
      createdAt: new Date().toISOString()
    };

    secrets.push(newSecret);
    writeSecrets(secrets);

    res.json({
      success: true,
      message: '你的秘密已被宽恕',
      secret: newSecret
    });
  } catch (error) {
    console.error('保存秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/secrets/random', (req, res) => {
  try {
    const secrets = readSecrets();
    const forgivenSecrets = secrets.filter(s => s.status === '已宽恕');

    if (forgivenSecrets.length === 0) {
      return res.json({
        hasSecret: false,
        message: '还没有被宽恕的秘密，成为第一个分享的人吧'
      });
    }

    const randomIndex = Math.floor(Math.random() * forgivenSecrets.length);
    const randomSecret = forgivenSecrets[randomIndex];
    const replies = readReplies().filter(r => r.secretId === randomSecret.id && r.status === 'active');

    res.json({
      hasSecret: true,
      secret: {
        id: randomSecret.id,
        content: randomSecret.content,
        status: randomSecret.status,
        createdAt: randomSecret.createdAt,
        replyCount: replies.length
      }
    });
  } catch (error) {
    console.error('获取随机秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/secrets/:id/replies', (req, res) => {
  try {
    const { id } = req.params;
    const replies = readReplies()
      .filter(r => r.secretId === id && r.status === 'active')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      replies
    });
  } catch (error) {
    console.error('获取回复时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.post('/api/secrets/:id/replies', (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '回复内容不能为空' });
    }

    const secrets = readSecrets();
    const secret = secrets.find(s => s.id === id);

    if (!secret || secret.status !== '已宽恕') {
      return res.status(404).json({ error: '秘密不存在或已被删除' });
    }

    const replies = readReplies();
    const newReply = {
      id: uuidv4(),
      secretId: id,
      content: content.trim(),
      status: 'active',
      createdAt: new Date().toISOString()
    };

    replies.push(newReply);
    writeReplies(replies);

    res.json({
      success: true,
      message: '回复成功',
      reply: newReply
    });
  } catch (error) {
    console.error('保存回复时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/admin/secrets', (req, res) => {
  try {
    const secrets = readSecrets()
      .filter(s => s.status === '已宽恕')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const replies = readReplies().filter(r => r.status === 'active');
    const secretsWithCount = secrets.map(s => ({
      ...s,
      replyCount: replies.filter(r => r.secretId === s.id).length
    }));

    res.json({
      success: true,
      secrets: secretsWithCount
    });
  } catch (error) {
    console.error('获取秘密列表时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/admin/replies', (req, res) => {
  try {
    const secrets = readSecrets();
    const replies = readReplies()
      .filter(r => r.status === 'active')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(r => ({
        ...r,
        secretContent: secrets.find(s => s.id === r.secretId)?.content || '秘密已删除'
      }));

    res.json({
      success: true,
      replies
    });
  } catch (error) {
    console.error('获取回复列表时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.delete('/api/admin/secrets/:id', (req, res) => {
  try {
    const { id } = req.params;
    const secrets = readSecrets();
    const secretIndex = secrets.findIndex(s => s.id === id && s.status === '已宽恕');

    if (secretIndex === -1) {
      return res.status(404).json({ error: '秘密不存在或已被删除' });
    }

    const secret = secrets[secretIndex];
    const recycle = readRecycle();
    recycle.push({
      id: uuidv4(),
      type: 'secret',
      originalId: secret.id,
      content: secret.content,
      source: '秘密管理',
      deletedAt: new Date().toISOString(),
      originalData: secret
    });

    secrets.splice(secretIndex, 1);
    writeSecrets(secrets);
    writeRecycle(recycle);

    res.json({
      success: true,
      message: '秘密已移入回收站'
    });
  } catch (error) {
    console.error('删除秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.delete('/api/admin/replies/:id', (req, res) => {
  try {
    const { id } = req.params;
    const replies = readReplies();
    const replyIndex = replies.findIndex(r => r.id === id && r.status === 'active');

    if (replyIndex === -1) {
      return res.status(404).json({ error: '回复不存在或已被删除' });
    }

    const reply = replies[replyIndex];
    const secrets = readSecrets();
    const secret = secrets.find(s => s.id === reply.secretId);

    const recycle = readRecycle();
    recycle.push({
      id: uuidv4(),
      type: 'reply',
      originalId: reply.id,
      content: reply.content,
      source: '回复管理',
      deletedAt: new Date().toISOString(),
      secretId: reply.secretId,
      secretContent: secret?.content || '秘密已删除',
      originalData: reply
    });

    replies.splice(replyIndex, 1);
    writeReplies(replies);
    writeRecycle(recycle);

    res.json({
      success: true,
      message: '回复已移入回收站'
    });
  } catch (error) {
    console.error('删除回复时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/recycle', (req, res) => {
  try {
    const recycle = readRecycle()
      .sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

    res.json({
      success: true,
      items: recycle
    });
  } catch (error) {
    console.error('获取回收站时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.post('/api/recycle/:id/restore', (req, res) => {
  try {
    const { id } = req.params;
    const recycle = readRecycle();
    const itemIndex = recycle.findIndex(r => r.id === id);

    if (itemIndex === -1) {
      return res.status(404).json({ error: '回收站项目不存在' });
    }

    const item = recycle[itemIndex];

    if (item.type === 'secret') {
      const secrets = readSecrets();
      secrets.push({
        ...item.originalData,
        status: '已宽恕'
      });
      writeSecrets(secrets);
    } else if (item.type === 'reply') {
      const replies = readReplies();
      replies.push({
        ...item.originalData,
        status: 'active'
      });
      writeReplies(replies);
    }

    recycle.splice(itemIndex, 1);
    writeRecycle(recycle);

    res.json({
      success: true,
      message: '恢复成功'
    });
  } catch (error) {
    console.error('恢复项目时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.delete('/api/recycle/:id', (req, res) => {
  try {
    const { id } = req.params;
    const recycle = readRecycle();
    const itemIndex = recycle.findIndex(r => r.id === id);

    if (itemIndex === -1) {
      return res.status(404).json({ error: '回收站项目不存在' });
    }

    recycle.splice(itemIndex, 1);
    writeRecycle(recycle);

    res.json({
      success: true,
      message: '已彻底删除'
    });
  } catch (error) {
    console.error('彻底删除项目时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.delete('/api/recycle', (req, res) => {
  try {
    writeRecycle([]);
    res.json({
      success: true,
      message: '回收站已清空'
    });
  } catch (error) {
    console.error('清空回收站时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`忏悔室后端服务运行在 http://localhost:${PORT}`);
});
