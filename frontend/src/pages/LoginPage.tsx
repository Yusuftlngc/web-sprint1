import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage, statusCode } from '../api/client';
import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
interface LoginErrors {
    email?: string;
    password?: string;
}
function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<LoginErrors>({});
    const { login } = useAuth();
    const navigate = useNavigate();
    const lock = useRef(false);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState('');
    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (lock.current)
            return;
        setMessage('');
        const found: LoginErrors = {};
        if (!email.includes("@"))
            found.email = "Geçerli bir e-posta girin.";
        if (password.length < 6)
            found.password = "Şifre en az 6 karakter olmalı.";
        setErrors(found);
        if (Object.keys(found).length)
            return;
        lock.current = true;
        setPending(true);
        try {
            await login(email.trim(), password);
            navigate('/admin');
        }
        catch (e) {
            setMessage(statusCode(e) === 401 ? 'E-posta ya da şifre hatalı.' : errorMessage(e));
        }
        finally {
            lock.current = false;
            setPending(false);
        }
    }
    return (<>
      <h2 className="bolum-baslik">Giriş Yap</h2>
      {message && <p className="hata-metni" role="alert">{message}</p>}
      <form className="form form-auth" noValidate onSubmit={handleSubmit}>
        <div className="form-alani">
          <label htmlFor="login-email">E-posta</label>
          <input id="login-email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setMessage(''); }} aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? "login-email-error" : undefined}/>
          {errors.email && <span className="hata-metni" id="login-email-error" role="alert">{errors.email}</span>}
        </div>
        <div className="form-alani">
          <label htmlFor="login-password">Şifre</label>
          <input id="login-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setMessage(''); }} aria-invalid={errors.password ? true : undefined} aria-describedby={errors.password ? "login-password-error" : undefined}/>
          {errors.password && <span className="hata-metni" id="login-password-error" role="alert">{errors.password}</span>}
        </div>
        <button className="buton" type="submit" disabled={pending}>{pending ? "Giriş yapılıyor..." : "Giriş yap"}</button>
      </form>
      <p className="form-baglantilari"><Link to="/forgot-password">Şifremi unuttum</Link><Link to="/register">Hesabın yok mu? Kayıt ol</Link></p>
    </>);
}
export default LoginPage;
