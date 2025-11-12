const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());


function success(res, statusCode, data) {
  return res.status(statusCode).json({
    status: 'success',
    data: data,
  });
}

function error(res, statusCode, code, message) {
  return res.status(statusCode).json({
    status: 'error',
    error: { code, message },
  });
}


app.use((req, res, next) => {
  const start = Date.now();
  console.log(`[REQ] ${req.method} ${req.originalUrl}`);
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[RES] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});


let tasks = [];
let nextId = 1;



// 1. POST /tasks 
app.post('/tasks', (req, res) => {
  const { title, description } = req.body;

  if (!title) {
    return error(res, 400, 'BAD_REQUEST', 'title은 필수입니다.');
  }

  const newTask = {
    id: nextId++,
    title,
    description: description || '',
    completed: false,
  };

  tasks.push(newTask);
  return success(res, 201, { task: newTask });
});

// 2. POST /tasks/bulk 
app.post('/tasks/bulk', (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return error(res, 400, 'BAD_REQUEST', 'items 배열이 비어있습니다.');
  }

  const created = [];
  for (const i of items) {
    if (!i.title) {
      return error(res, 400, 'BAD_REQUEST', '모든 항목에 title이 필요합니다.');
    }
    const t = { id: nextId++, title: i.title, description: i.description || '', completed: false };
    tasks.push(t);
    created.push(t);
  }

  return success(res, 201, { created });
});



// 3. GET /tasks 
app.get('/tasks', (req, res) => {
  return success(res, 200, { tasks });
});

// 4. GET /tasks/:id 
app.get('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);

  if (!task) {
    return error(res, 404, 'NOT_FOUND', '해당 ID의 task를 찾을 수 없습니다.');
  }

  return success(res, 200, { task });
});



// 5. PUT /tasks/:id 
app.put('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const { title, description, completed } = req.body;

  const task = tasks.find(t => t.id === id);
  if (!task) return error(res, 404, 'NOT_FOUND', 'task를 찾을 수 없습니다.');

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (completed !== undefined) task.completed = completed;

  return success(res, 200, { task });
});

// 6. PUT /tasks/:id/complete 
app.put('/tasks/:id/complete', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);

  if (!task) return error(res, 404, 'NOT_FOUND', 'task를 찾을 수 없습니다.');
  if (task.completed) return error(res, 409, 'ALREADY_DONE', '이미 완료된 task입니다.');

  task.completed = true;
  return success(res, 200, { task });
});



// 7. DELETE /tasks/:id 
app.delete('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex(t => t.id === id);

  if (index === -1) return error(res, 404, 'NOT_FOUND', 'task를 찾을 수 없습니다.');

  const deleted = tasks[index];
  tasks.splice(index, 1);

  return success(res, 200, { deleted });
});

// 8. DELETE /tasks/:id/hard 
app.delete('/tasks/:id/hard', (req, res, next) => {
  if (tasks.length === 0) {
    return error(res, 503, 'SERVICE_UNAVAILABLE', '현재 삭제할 task가 없습니다.');
  }

  try {
    throw new Error('DB 연결 실패 (테스트용)');
  } catch (err) {
    next(err); 
  }
});


app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({
    status: 'error',
    error: { code: 'INTERNAL_SERVER_ERROR', message: err.message },
  });
});


//서버실행
app.listen(port, () => {
  console.log(`✅ Server running on http://localhost:${port}`);
});
