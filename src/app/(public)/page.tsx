'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

// Simple SVG components for tech logos to float in the background
const AndroidLogo = () => <svg viewBox="0 0 24 24" fill="#3DDC84" width="100%" height="100%"><path d="M17.523 15.341l1.824-3.16a.434.434 0 00-.157-.591.433.433 0 00-.59.157l-1.87 3.24a11.168 11.168 0 00-9.458 0l-1.87-3.24a.433.433 0 00-.59-.157.433.433 0 00-.158.59l1.824 3.162C4.136 16.518 2.5 19.096 2.5 22h19c0-2.905-1.636-5.483-3.977-6.659zM8.333 19.333a1.083 1.083 0 110-2.166 1.083 1.083 0 010 2.166zm7.334 0a1.083 1.083 0 110-2.166 1.083 1.083 0 010 2.166z"/></svg>;
const GCPLogo = () => <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12.06 11.51L14.7 16l3.41-5.91H22L14.7 0h-5.28l5.28 9.15h-2.64l-2.64-4.57H4.15l1.32 2.29h6.59l-1.32 2.29H5.47l1.32 2.3h5.27z" fill="#4285F4"/><path d="M22 10.09l-3.41 5.91h-6.59l-1.32 2.3h9.23L24 11.38z" fill="#FBBC04"/><path d="M9.42 16L6 21.91l-1.32-2.3L8.1 13.7z" fill="#34A853"/><path d="M6 21.91h5.28l1.32-2.29H7.32z" fill="#EA4335"/><path d="M4.68 19.61L0 11.51h2.64l3.36 5.81z" fill="#4285F4"/></svg>;
const FigmaLogo = () => <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M8.5 2C10.433 2 12 3.567 12 5.5S10.433 9 8.5 9 5 7.433 5 5.5 6.567 2 8.5 2z" fill="#F24E1E"/><path d="M15.5 2C17.433 2 19 3.567 19 5.5S17.433 9 15.5 9 12 7.433 12 5.5 13.567 2 15.5 2z" fill="#FF7262"/><path d="M8.5 9C10.433 9 12 10.567 12 12.5S10.433 16 8.5 16 5 14.433 5 12.5 6.567 9 8.5 9z" fill="#A259FF"/><path d="M15.5 9C17.433 9 19 10.567 19 12.5S17.433 16 15.5 16 12 14.433 12 12.5 13.567 9 15.5 9z" fill="#1ABCFE"/><path d="M8.5 16C10.433 16 12 17.567 12 19.5S10.433 23 8.5 23 5 21.433 5 19.5 6.567 16 8.5 16z" fill="#0ACF83"/></svg>;
const TFLogo = () => <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M11.39 12.02l4.13-2.38 4.14 2.38v6.62l-4.14 2.38-4.13-2.38v-6.62z" fill="#FF8F00"/><path d="M11.39 5.4l4.13-2.38 4.14 2.38v6.62l-4.14-2.38-4.13 2.38V5.4z" fill="#FFA000"/><path d="M3.12 16.78l4.13-2.38 4.14 2.38v4.77l-4.14 2.38-4.13-2.38v-4.77z" fill="#FF6F00"/></svg>;
const Sparkle = () => <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z" fill="url(#sparkle-grad)" /><defs><linearGradient id="sparkle-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#4285F4" /><stop offset="0.5" stopColor="#34A853" /><stop offset="1" stopColor="#EA4335" /></linearGradient></defs></svg>;

export default function Home() {
  const domains = useMemo(() => [
    'Cloud', 'WebDev', 'Android', 'Design', 'AI/ML', 'Cybersecurity', 'Web3 and Blockchain', 'DSA', 'UI/UX'
  ], []);
  
  const [domainIndex, setDomainIndex] = useState(0);
  const [displayText, setDisplayText] = useState(domains[0]);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (domainIndex + 1) % domains.length;
      const nextWord = domains[nextIndex];
      let iteration = 0;
      
      const scrambleInterval = setInterval(() => {
        setDisplayText(
          nextWord
            .split("")
            .map((letter, index) => {
              if (index < iteration) {
                return nextWord[index];
              }
              const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
              return chars[Math.floor(Math.random() * chars.length)];
            })
            .join("")
        );
        
        if (iteration >= nextWord.length) {
          clearInterval(scrambleInterval);
          setDomainIndex(nextIndex);
        }
        
        iteration += 1 / 3;
      }, 30);
      
    }, 3000);
    
    return () => clearInterval(interval);
  }, [domainIndex, domains]);

  const icons = useMemo(() => {
    const components = [AndroidLogo, GCPLogo, FigmaLogo, TFLogo, Sparkle];
    // Deterministic pseudo-random values: Math.random() here gives the server and browser
    // different layouts and causes a hydration mismatch
    const rand = (i: number, salt: number) => {
      const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      Component: components[i % components.length],
      left: `${(5 + rand(i, 1) * 90).toFixed(2)}%`,
      top: `${(5 + rand(i, 2) * 90).toFixed(2)}%`,
      delay: `${(rand(i, 3) * 5).toFixed(2)}s`,
      duration: `${(10 + rand(i, 4) * 15).toFixed(2)}s`,
      size: rand(i, 5) > 0.5 ? 24 : 16,
    }));
  }, []);

  return (
    <section className="relative min-h-[calc(100vh-64px)] bg-[#1E2028] flex flex-col items-center justify-center overflow-hidden w-full font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes float-simple {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
      `}} />

      {/* Grid Pattern in corners */}
      <div 
        className="absolute top-0 left-0 w-1/3 h-1/2 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(#ea4335 1px, transparent 1px), linear-gradient(90deg, #ea4335 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at top left, black 30%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(ellipse at top left, black 30%, transparent 70%)'
        }}
      />
      <div 
        className="absolute bottom-0 right-0 w-1/3 h-1/2 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(#4285f4 1px, transparent 1px), linear-gradient(90deg, #4285f4 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at bottom right, black 30%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(ellipse at bottom right, black 30%, transparent 70%)'
        }}
      />

      {/* Floating Icons */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {icons.map((icon) => (
          <div
            key={icon.id}
            className="absolute"
            style={{
              left: icon.left,
              top: icon.top,
              width: icon.size,
              height: icon.size,
              animation: `float-simple ${icon.duration} ease-in-out infinite ${icon.delay}`,
            }}
          >
            <icon.Component />
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="relative z-20 text-center flex flex-col items-center max-w-3xl px-4">
        <h1 className="text-white font-black text-5xl md:text-[5rem] leading-[1.2] tracking-tight mb-2">
          Join the <br />
          <span className="inline-block text-[#4285F4] font-mono tracking-normal min-w-[200px] md:min-w-[300px]">
            {displayText}
          </span> <br />
          Core Team
        </h1>
        
        <p className="text-[#a1a1aa] mt-4 max-w-2xl text-center text-sm md:text-base px-4 leading-relaxed font-medium">
          Become a leader in the tech community. Drive innovation, organize impactful events, and grow your skills with a passionate team at GDG On Campus TIU.
        </p>
        
        <div className="mt-10">
          <Link 
            href="/applications" 
            className="inline-flex bg-[#2452A2] hover:bg-[#1a3d7a] text-[#8ab4f8] hover:text-white px-8 py-3 rounded-[12px] text-[15px] font-bold tracking-wide transition-all duration-200 shadow-lg shadow-black/20"
          >
            Register for Interviews
          </Link>
        </div>
      </div>

    </section>
  );
}
