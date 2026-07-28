"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Clapperboard, Music2, Sparkles, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.2),_transparent_55%)]" />
        <motion.div
          className="absolute -left-20 top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl"
          animate={{ y: [0, 30, 0], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
          animate={{ y: [0, -40, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
        <div className="absolute inset-0 grid-noise opacity-50" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold brand-gradient">AI Music Video Studio</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost">Sign in</Button>
          </Link>
          <Link href="/register">
            <Button>Start creating</Button>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col px-6 pb-24 pt-16 md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl"
        >
          <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight text-white md:text-7xl">
            AI Music Video Studio
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300 md:text-xl">
            Upload a song, lock character identity, and generate a complete cinematic music video
            timed to real musical transitions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register">
              <Button size="lg">
                Create your first video <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="secondary">
                Open studio
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.7 }}
          className="mt-20 grid gap-4 md:grid-cols-3"
        >
          {[
            {
              icon: Music2,
              title: "Music-aware chapters",
              body: "BPM, beats, chorus, verse, bridge, and silence detection — never fixed 10s cuts.",
            },
            {
              icon: Users,
              title: "Character consistency",
              body: "Same face, clothes, hijab, hairstyle, accessories, colors, and proportions.",
            },
            {
              icon: Clapperboard,
              title: "Full pipeline",
              body: "Story AI, multi-provider generation, FFmpeg merge, timeline editing, downloads.",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.1 }}
              className="glass rounded-3xl p-6"
            >
              <item.icon className="mb-4 h-6 w-6 text-cyan-300" />
              <h2 className="text-lg font-medium text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.body}</p>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
