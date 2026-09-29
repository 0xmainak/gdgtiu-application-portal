const { SignJWT } = require('jose');

async function test() {
  const secret = process.env.SESSION_SECRET || 'your_super_secret_session_key_here45345';
  const key = new TextEncoder().encode(secret);
  
  const token = await new SignJWT({
    userId: 'superadmin',
    email: 'admin@gdgtiu.tech',
    role: 'superadmin'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);

  const res = await fetch('http://localhost:3000/api/admin/applications', {
    headers: {
      Cookie: `gdgtiu_session=${token}`
    }
  });

  const text = await res.text();
  console.log(res.status, text);
}

test();
