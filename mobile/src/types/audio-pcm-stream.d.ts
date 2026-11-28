declare module '@fugood/react-native-audio-pcm-stream' {
  export interface LiveAudioStreamOptions {
    sampleRate: number;
    channels: 1 | 2;
    bitsPerSample: 8 | 16;
    audioSource?: number;
    wavFile?: string;
    bufferSize?: number;
  }

  export interface LiveAudioStream {
    init(options: LiveAudioStreamOptions): void;
    start(): void;
    stop(): Promise<string>;
    on(event: 'data', callback: (data: string) => void): { remove(): void };
  }

  const stream: LiveAudioStream;
  export default stream;
}
