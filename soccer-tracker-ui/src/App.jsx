import { useState } from 'react'
import './App.css'
import AuthForm from './components/AuthForm'
import Dashboard from './components/Dashboard'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const handleAuthSuccess = (userData, token) => {
    setIsAuthenticated(true);
    setUser(userData);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  return (
    <>
      {isAuthenticated ? (
        <div>
          <h1>Welcome, {user?.username}!</h1>
          <button onClick={() => {
            setIsAuthenticated(false);
            localStorage.removeItem('user');
            localStorage.removeItem('token');
          }}>Logout</button>
          <Dashboard user={user} token={localStorage.getItem('token')} />
        </div>
      ) : (   
        <AuthForm onAuthSuccess={handleAuthSuccess} />
      )}  
    </>
  )
}

export default App
