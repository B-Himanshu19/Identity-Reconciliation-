// Task CRUD UI component
import * as React from 'react';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import TaskService from 'frontend/services/task.service';
import { Task } from 'frontend/types/task';
import { getAccessTokenFromStorage } from 'frontend/utils/storage-util';
import Button from 'frontend/components/button';
import Input from 'frontend/components/input';

const taskService = new TaskService();

const Dashboard: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);

    const loadTasks = async () => {
        const token = getAccessTokenFromStorage();
        if (!token) return;
        try {
            const res = await taskService.getTasks(token);
            setTasks((res.data as any).items?.map((t: any) => new Task(t)) || []);
        } catch (e: any) { toast.error(e.message); }
    };

    useEffect(() => { loadTasks(); }, []);

    const handleSubmit = async () => {
        const token = getAccessTokenFromStorage();
        if (!token || !title || !description) return;
        try {
            if (editingId) {
                await taskService.updateTask(token, editingId, title, description);
                toast.success('Task updated');
            } else {
                await taskService.createTask(token, title, description);
                toast.success('Task created');
            }
            setTitle(''); setDescription(''); setEditingId(null);
            loadTasks();
        } catch (e: any) { toast.error(e.message); }
    };

    const handleEdit = (task: Task) => {
        setEditingId(task.id); setTitle(task.title); setDescription(task.description);
    };

    const handleDelete = async (id: string) => {
        const token = getAccessTokenFromStorage();
        if (!token) return;
        try {
            await taskService.deleteTask(token, id);
            toast.success('Task deleted');
            loadTasks();
        } catch (e: any) { toast.error(e.message); }
    };

    const handleCancel = () => { setEditingId(null); setTitle(''); setDescription(''); };

    return (
        <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
            <h1 style={{ marginBottom: '20px' }}>Tasks</h1>
            <div style={{ marginBottom: '20px' }}>
                <div style={{ marginBottom: '10px' }}><Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
                <div style={{ marginBottom: '10px' }}><Input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <Button onClick={handleSubmit}>{editingId ? 'Update' : 'Add'} Task</Button>
                    {editingId && <Button onClick={handleCancel}>Cancel</Button>}
                </div>
            </div>
            <div>
                {tasks.map((task) => (
                    <div key={task.id} style={{ padding: '15px', border: '1px solid #ccc', borderRadius: '8px', marginBottom: '10px' }}>
                        <h3>{task.title}</h3>
                        <p>{task.description}</p>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                            <Button onClick={() => handleEdit(task)}>Edit</Button>
                            <Button onClick={() => handleDelete(task.id)}>Delete</Button>
                        </div>
                    </div>
                ))}
                {tasks.length === 0 && <p>No tasks yet</p>}
            </div>
        </div>
    );
};

export default Dashboard;
