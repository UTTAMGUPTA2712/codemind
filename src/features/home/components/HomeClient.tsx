"use client";

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Image from "next/image";
import "./home.css";

export default function HomeClient() {
    const [greetMsg, setGreetMsg] = useState("");
    const [name, setName] = useState("");

    async function greet() {
        // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
        setGreetMsg(await invoke("greet", { name }));
    }

    return (
        <main className="container">
            <h1>Welcome to Tauri + React</h1>

            <div className="row">
                <a href="https://nextjs.org" target="_blank">
                    <Image
                        width={96}
                        height={96}
                        src="/next.svg"
                        className="logo next"
                        alt="Next.js logo"
                        priority
                    />
                </a>
                <a href="https://tauri.app" target="_blank">
                    <Image
                        width={96}
                        height={96}
                        src="/tauri.svg"
                        className="logo tauri"
                        alt="Tauri logo"
                        priority
                    />
                </a>
                <a href="https://react.dev" target="_blank">
                    <Image
                        width={96}
                        height={96}
                        src="/react.svg"
                        className="logo react"
                        alt="React logo"
                        priority
                    />
                </a>
            </div>
            <p>Click on the Tauri, Next.js, and React logos to learn more.</p>

            <form
                className="row"
                onSubmit={(e) => {
                    e.preventDefault();
                    greet();
                }}
            >
                <input
                    id="greet-input"
                    onChange={(e) => setName(e.currentTarget.value)}
                    placeholder="Enter a name..."
                />
                <button type="submit">Greet</button>
            </form>
            <p>{greetMsg}</p>
        </main>
    );
}
