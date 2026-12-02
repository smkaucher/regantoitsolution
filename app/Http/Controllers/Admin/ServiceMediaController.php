<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\ServiceItem;
use App\Models\ServiceItemMedia;
use App\Support\MediaCompressor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/** The pictures and videos of a service's page ("Designs we build"): upload (compressed automatically), sort, rename the category, delete. */
class ServiceMediaController extends Controller
{
    public function index(Service $service, ServiceItem $item)
    {
        $this->own($service, $item);
        $media = $item->media()->get();

        return view('admin.services.media', [
            'service' => $service,
            'item' => $item,
            'media' => $media,
            'categories' => $media->pluck('category')->filter()->unique()->values(),
            'ffmpeg' => MediaCompressor::ffmpeg() !== null,
            'limit' => ini_get('upload_max_filesize'),
        ]);
    }

    public function store(Request $request, Service $service, ServiceItem $item)
    {
        $this->own($service, $item);
        $request->validate([
            'files' => 'required|array|min:1|max:30',
            'files.*' => 'file|mimetypes:image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,video/x-matroska',
            'category' => 'nullable|string|max:80',
        ], [
            'files.required' => 'Choose at least one picture or video. If you did, it is larger than the server allows (' . ini_get('upload_max_filesize') . ' each).',
            'files.*.mimetypes' => 'Only JPG, PNG, WebP pictures and MP4, MOV, WebM videos can be uploaded.',
            'files.*.uploaded' => 'A file was too large for the server (' . ini_get('upload_max_filesize') . ' each).',
        ]);

        $category = trim((string) $request->input('category')) ?: null;
        $order = (int) $item->media()->max('sort_order');
        $done = 0;
        $errors = [];
        foreach ($request->file('files') as $file) {
            try {
                $row = MediaCompressor::store($file, 'services/designs');
                $item->media()->create($row + ['category' => $category, 'sort_order' => ++$order]);
                $done++;
            } catch (\Throwable $e) {
                report($e);
                $errors[] = $file->getClientOriginalName() . ': ' . $e->getMessage();
            }
        }

        $back = back();
        if ($done) {
            $back = $back->with('ok', $done . ($done === 1 ? ' file' : ' files') . ' uploaded and compressed.');
        }

        return $errors ? $back->withErrors(['files' => implode(' ', $errors)]) : $back;
    }

    public function update(Request $request, Service $service, ServiceItem $item, ServiceItemMedia $media)
    {
        $this->own($service, $item, $media);
        $data = $request->validate(['category' => 'nullable|string|max:80', 'sort_order' => 'nullable|integer|min:0|max:65535']);
        $media->update(['category' => trim((string) ($data['category'] ?? '')) ?: null] + (isset($data['sort_order']) ? ['sort_order' => $data['sort_order']] : []));

        return back()->with('ok', 'Saved.');
    }

    public function destroy(Service $service, ServiceItem $item, ServiceItemMedia $media)
    {
        $this->own($service, $item, $media);
        Storage::disk('public')->delete($media->uploadedFiles());
        $media->delete();

        return back()->with('ok', 'Removed from the page.');
    }

    private function own(Service $service, ServiceItem $item, ?ServiceItemMedia $media = null): void
    {
        // (int) on both sides: some servers' MySQL driver returns foreign keys as strings ("7"), which `===` would refuse.
        abort_unless((int) $item->service_id === (int) $service->id && (!$media || (int) $media->service_item_id === (int) $item->id), 404);
    }
}
