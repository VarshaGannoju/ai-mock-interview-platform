"use client";

import { useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface InputBoxProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  isRecording?: boolean;
  isTranscribing?: boolean;
  recordingSeconds?: number;
  onToggleRecording?: () => void;
  placeholder?: string;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function InputBox({
  onSend,
  disabled,
  isRecording = false,
  isTranscribing = false,
  recordingSeconds = 0,
  onToggleRecording,
  placeholder = "Type your answer or use the mic...",
}: InputBoxProps) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (input.trim() && !disabled && !isRecording && !isTranscribing) {
      onSend(input.trim());
      setInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-border bg-background p-4 space-y-2">
      {isRecording && (
        <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-600 border border-red-500/20">
          <span className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Listening... Speak clearly into your microphone
          </span>
          <span className="font-mono font-semibold">
            {formatDuration(recordingSeconds)}
          </span>
        </div>
      )}

      {isTranscribing && (
        <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Converting speech to text...</span>
        </div>
      )}

      <div className="flex gap-2 items-center">
        {onToggleRecording && (
          <Button
            type="button"
            variant={isRecording ? "destructive" : "outline"}
            onClick={onToggleRecording}
            disabled={disabled || isTranscribing}
            title={isRecording ? "Stop recording & submit" : "Speak answer"}
            className={
              isRecording
                ? "gap-1.5 bg-red-600 text-white hover:bg-red-700"
                : "gap-1.5"
            }
          >
            {isTranscribing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span className="hidden sm:inline">Speak</span>
              </>
            )}
          </Button>
        )}

        <Input
          type="text"
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || isRecording || isTranscribing}
          className="flex-1"
        />
        <Button
          onClick={handleSend}
          disabled={
            disabled || isRecording || isTranscribing || !input.trim()
          }
        >
          Send
        </Button>
      </div>
    </div>
  );
}