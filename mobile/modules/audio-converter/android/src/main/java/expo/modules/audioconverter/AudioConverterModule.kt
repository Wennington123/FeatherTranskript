package expo.modules.audioconverter

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

private const val TARGET_RATE = 16000
private const val TARGET_CHANNELS = 1
private const val TARGET_BITS = 16

/**
 * Decodifica qualquer áudio suportado pelo Android (m4a, mp3, ogg, flac, amr, wav...)
 * para um WAV PCM 16 kHz mono — formato exigido pelo whisper.cpp.
 */
class AudioConverterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AudioConverter")

    AsyncFunction("decodeToWav") { sourceUri: String, targetPath: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("Contexto Android indisponível")
      val durationMs = decode(context, sourceUri, targetPath)
      mapOf("path" to targetPath, "durationMs" to durationMs)
    }
  }

  private fun decode(context: Context, sourceUri: String, targetPath: String): Double {
    val extractor = MediaExtractor()
    if (sourceUri.startsWith("file://")) {
      extractor.setDataSource(Uri.parse(sourceUri).path!!)
    } else {
      extractor.setDataSource(context, Uri.parse(sourceUri), null)
    }

    var trackIndex = -1
    var format: MediaFormat? = null
    for (i in 0 until extractor.trackCount) {
      val candidate = extractor.getTrackFormat(i)
      val mime = candidate.getString(MediaFormat.KEY_MIME) ?: continue
      if (mime.startsWith("audio/")) {
        trackIndex = i
        format = candidate
        break
      }
    }
    if (trackIndex < 0 || format == null) {
      extractor.release()
      throw IllegalArgumentException("O arquivo não tem faixa de áudio")
    }

    extractor.selectTrack(trackIndex)
    val mime = format.getString(MediaFormat.KEY_MIME)!!
    var sampleRate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
    var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)

    val codec = MediaCodec.createDecoderByType(mime)
    codec.configure(format, null, null, 0)
    codec.start()

    val outFile = File(targetPath)
    outFile.parentFile?.mkdirs()
    val raf = RandomAccessFile(outFile, "rw")
    raf.setLength(0)
    raf.write(ByteArray(44)) // cabeçalho provisório, reescrito no final

    var totalPcm = 0L
    val info = MediaCodec.BufferInfo()
    var inputDone = false
    var outputDone = false
    var idleRounds = 0

    while (!outputDone) {
      if (!inputDone) {
        val inIndex = codec.dequeueInputBuffer(10_000)
        if (inIndex >= 0) {
          val buffer = codec.getInputBuffer(inIndex)!!
          val size = extractor.readSampleData(buffer, 0)
          if (size < 0) {
            codec.queueInputBuffer(inIndex, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
            inputDone = true
          } else {
            codec.queueInputBuffer(inIndex, 0, size, extractor.sampleTime, 0)
            extractor.advance()
          }
          idleRounds = 0
        }
      }

      val outIndex = codec.dequeueOutputBuffer(info, 10_000)
      if (outIndex == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        val outputFormat = codec.outputFormat
        sampleRate = outputFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE)
        channels = outputFormat.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
        idleRounds = 0
      } else if (outIndex >= 0) {
        val buffer = codec.getOutputBuffer(outIndex)!!
        if (info.size > 0) {
          buffer.position(info.offset)
          buffer.limit(info.offset + info.size)
          val samples = ShortArray(info.size / 2)
          buffer.order(ByteOrder.nativeOrder()).asShortBuffer().get(samples)
          val mono = toMono(samples, channels)
          val resampled = resample(mono, sampleRate)
          val bytes = ByteArray(resampled.size * 2)
          var i = 0
          for (s in resampled) {
            val value = s.toInt()
            bytes[i++] = (value and 0xFF).toByte()
            bytes[i++] = ((value shr 8) and 0xFF).toByte()
          }
          raf.write(bytes)
          totalPcm += bytes.size
        }
        codec.releaseOutputBuffer(outIndex, false)
        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) outputDone = true
        idleRounds = 0
      } else if (inputDone) {
        // Proteção contra codecs que não emitem EOS.
        idleRounds += 1
        if (idleRounds > 50) outputDone = true
      }
    }

    codec.stop()
    codec.release()
    extractor.release()

    writeHeader(raf, totalPcm)
    raf.close()

    return totalPcm / (TARGET_RATE * 2.0) * 1000.0
  }

  private fun toMono(input: ShortArray, channels: Int): FloatArray {
    if (channels <= 1) return FloatArray(input.size) { input[it] / 32768f }
    val frames = input.size / channels
    val out = FloatArray(frames)
    for (frame in 0 until frames) {
      var sum = 0f
      for (c in 0 until channels) sum += input[frame * channels + c] / 32768f
      out[frame] = sum / channels
    }
    return out
  }

  private fun resample(input: FloatArray, inRate: Int): ShortArray {
    if (inRate <= 0 || input.isEmpty()) return ShortArray(0)
    if (inRate == TARGET_RATE) {
      return ShortArray(input.size) { index ->
        (input[index].coerceIn(-1f, 1f) * 32767f).toInt().toShort()
      }
    }
    val ratio = inRate.toDouble() / TARGET_RATE
    val outSize = max(1, floor(input.size / ratio).toInt())
    val out = ShortArray(outSize)
    for (i in 0 until outSize) {
      val position = i * ratio
      val index = min(position.toInt(), input.size - 1)
      val next = min(index + 1, input.size - 1)
      val fraction = (position - index).toFloat()
      val value = input[index] * (1 - fraction) + input[next] * fraction
      out[i] = (value.coerceIn(-1f, 1f) * 32767f).toInt().toShort()
    }
    return out
  }

  private fun writeHeader(raf: RandomAccessFile, dataBytes: Long) {
    val byteRate = TARGET_RATE * TARGET_CHANNELS * TARGET_BITS / 8
    val blockAlign = TARGET_CHANNELS * TARGET_BITS / 8
    val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
    header.put("RIFF".toByteArray())
    header.putInt((36 + dataBytes).toInt())
    header.put("WAVE".toByteArray())
    header.put("fmt ".toByteArray())
    header.putInt(16)
    header.putShort(1)
    header.putShort(TARGET_CHANNELS.toShort())
    header.putInt(TARGET_RATE)
    header.putInt(byteRate)
    header.putShort(blockAlign.toShort())
    header.putShort(TARGET_BITS.toShort())
    header.put("data".toByteArray())
    header.putInt(dataBytes.toInt())
    raf.seek(0)
    raf.write(header.array())
  }
}
