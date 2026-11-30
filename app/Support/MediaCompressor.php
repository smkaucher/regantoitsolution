<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;

/**
 * Compresses what the admin uploads for the "Designs we build" gallery, so the website stays fast on a slow
 * connection while the full quality is still there on request.
 *
 * Pictures: re-encoded as WebP in three sizes (640 / 1280 / 1920 px wide, never enlarged): the small one for
 * phones, the middle one by default, the big one for "Full quality".
 * Videos: re-encoded with ffmpeg as H.264 MP4 (720p default, 1080p full quality, "faststart" so they start playing
 * before they are fully downloaded) plus a poster picture. Without ffmpeg on the server a video is stored as it
 * was uploaded (compressed = false) and the admin page says so. Set FFMPEG_PATH in .env if ffmpeg isn't on PATH.
 */
class MediaCompressor
{
    public const WIDTHS = ['thumb' => 640, 'path' => 1280, 'full' => 1920];

    public static function ffmpeg(): ?string
    {
        static $bin = false;
        if ($bin !== false) {
            return $bin;
        }
        foreach (array_filter([env('FFMPEG_PATH'), 'ffmpeg']) as $candidate) {
            try {
                $p = new Process([$candidate, '-version']);
                $p->setTimeout(10);
                $p->run();
                if ($p->isSuccessful()) {
                    return $bin = $candidate;
                }
            } catch (\Throwable) {
            }
        }

        return $bin = null;
    }

    public static function store(UploadedFile $file, string $dir): array
    {
        return str_starts_with((string) $file->getMimeType(), 'video/') ? self::video($file, $dir) : self::image($file, $dir);
    }

    private static function image(UploadedFile $file, string $dir): array
    {
        $src = $file->getRealPath();
        $mime = $file->getMimeType();
        $loaders = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'];
        $info = @getimagesize($src);
        if (!isset($loaders[$mime]) || !$info || $info[0] * $info[1] > 60_000_000) {
            throw new \RuntimeException('This picture cannot be read. Use a JPG, PNG or WebP file under 60 megapixels.');
        }
        $img = @$loaders[$mime]($src);
        if (!$img) {
            throw new \RuntimeException('This picture cannot be read.');
        }
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $angle = [3 => 180, 6 => -90, 8 => 90][@exif_read_data($src)['Orientation'] ?? 1] ?? 0;
            if ($angle) {
                $img = imagerotate($img, $angle, 0);
            }
        }
        imagepalettetotruecolor($img);
        imagealphablending($img, false);
        imagesavealpha($img, true);
        [$w, $h] = [imagesx($img), imagesy($img)];

        $base = trim($dir, '/') . '/' . bin2hex(random_bytes(12));
        $names = [];
        $made = []; // width => stored name, so a small original isn't stored three times
        $total = 0;
        foreach (self::WIDTHS as $key => $width) {
            $tw = min($width, $w); // never enlarge
            if (isset($made[$tw])) {
                $names[$key] = $made[$tw];
                continue;
            }
            $copy = $tw < $w ? imagescale($img, $tw, max(1, (int) round($h * $tw / $w)), IMG_BICUBIC) : $img;
            $tmp = tempnam(sys_get_temp_dir(), 'mc');
            imagewebp($copy, $tmp, 80);
            if ($copy !== $img) {
                imagedestroy($copy);
            }
            $name = $base . '-' . $tw . '.webp';
            Storage::disk('public')->put($name, file_get_contents($tmp));
            $total += (int) filesize($tmp);
            @unlink($tmp);
            $names[$key] = $made[$tw] = $name;
        }
        imagedestroy($img);

        return [
            'type' => 'image', 'path' => $names['path'], 'thumb' => $names['thumb'], 'full' => $names['full'],
            'width' => $w, 'height' => $h, 'original_size' => (int) $file->getSize(), 'stored_size' => $total, 'compressed' => true,
        ];
    }

    private static function video(UploadedFile $file, string $dir): array
    {
        $disk = Storage::disk('public');
        $base = trim($dir, '/') . '/' . bin2hex(random_bytes(12));
        $original = (int) $file->getSize();
        $ff = self::ffmpeg();

        if (!$ff) {
            $ext = strtolower($file->getClientOriginalExtension()) ?: 'mp4';
            $name = $file->storeAs($dir, basename($base) . '.' . $ext, 'public');

            return ['type' => 'video', 'path' => $name, 'thumb' => null, 'full' => null, 'width' => null, 'height' => null,
                'original_size' => $original, 'stored_size' => $original, 'compressed' => false];
        }

        @set_time_limit(0);
        $disk->makeDirectory($dir);
        $in = $file->getRealPath();
        $run = function (array $args) use ($ff) {
            $p = new Process(array_merge([$ff, '-y', '-hide_banner', '-loglevel', 'error'], $args));
            $p->setTimeout(1800);
            $p->run();
            if (!$p->isSuccessful()) {
                throw new \RuntimeException('The video could not be compressed. ' . trim(substr($p->getErrorOutput(), -300)));
            }
        };
        $encode = function (int $height, string $rel, int $crf) use ($in, $disk, $run) {
            // scales down only (never enlarges); even width for H.264
            $run(['-i', $in, '-vf', "scale=-2:'min($height,ih)'", '-c:v', 'libx264', '-preset', 'medium', '-crf', (string) $crf,
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', $disk->path($rel)]);
        };

        $path = $base . '-720.mp4';
        $full = $base . '-1080.mp4';
        $poster = $base . '-poster.webp';
        $encode(720, $path, 26);
        $encode(1080, $full, 23);
        $run(['-ss', '1', '-i', $in, '-frames:v', '1', '-vf', 'scale=640:-2', $disk->path($poster)]);
        if (!$disk->exists($poster)) { // a video shorter than one second
            $run(['-i', $in, '-frames:v', '1', '-vf', 'scale=640:-2', $disk->path($poster)]);
        }

        if ($disk->size($full) >= $disk->size($path) * 0.95) {
            $disk->delete($full); // a small source: the 1080p copy is no better than the 720p one, keep one file
            $full = null;
        }
        $stored = $disk->size($path) + ($full ? $disk->size($full) : 0) + ($disk->exists($poster) ? $disk->size($poster) : 0);

        return ['type' => 'video', 'path' => $path, 'thumb' => $disk->exists($poster) ? $poster : null, 'full' => $full,
            'width' => null, 'height' => null, 'original_size' => $original, 'stored_size' => $stored, 'compressed' => true];
    }
}
