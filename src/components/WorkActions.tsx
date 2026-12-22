"use client";
import { useEffect, useRef, useState } from "react";

interface Props {
  title: string;
  author: string;
  copyLabel: string;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function WorkActions({ title, author, copyLabel }: Props) {
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function say(message: string) {
    setStatus(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 2500);
  }

  async function copy() {
    // The rendered text is the source of truth, so long prose is not shipped to the browser twice.
    const blocks = [...document.querySelectorAll<HTMLElement>("[data-text] > p")];
    const body = blocks
      .map((p) => [...p.querySelectorAll("[data-line]")].map((l) => l.textContent).join("\n"))
      .join("\n\n");
    const ok = await writeClipboard(`${title}\n${author}\n\n${body}\n\n${location.origin}${location.pathname}`);
    say(ok ? "ტექსტი დაკოპირდა" : "კოპირება ვერ მოხერხდა. მონიშნეთ ტექსტი ხელით");
  }

  async function share() {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${title}, ${author}`, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    say((await writeClipboard(url)) ? "ბმული დაკოპირდა" : "დააკოპირეთ ბმული მისამართის ველიდან");
  }

  // The pressed button is hidden by the switch, so focus moves to the one that replaces it.
  function setReading(on: boolean) {
    const root = document.documentElement;
    if (root.hasAttribute("data-reading") === on) return;
    root.toggleAttribute("data-reading", on);
    document.querySelector<HTMLElement>(on ? ".reading-off" : ".reading-on")?.focus({ preventScroll: on });
    if (on) window.scrollTo({ top: 0 });
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setReading(false);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      setReading(false);
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="actions">
      <button type="button" className="btn" onClick={copy}>{copyLabel}</button>
      <button type="button" className="btn" onClick={share}>გაზიარება</button>
      <button type="button" className="btn reading-on" onClick={() => setReading(true)}>მხოლოდ ტექსტი</button>
      <button type="button" className="btn reading-off" onClick={() => setReading(false)}>სრული გვერდი</button>
      <p className="status" role="status">{status}</p>
    </div>
  );
}
