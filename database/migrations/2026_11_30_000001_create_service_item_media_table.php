<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    // Pictures and videos shown on a service's own page ("Designs we build"), managed in the admin panel.
    // The design pictures that were kept in public/assets/img/designs (config/service_designs.php) are imported
    // as rows, so from now on the admin panel controls all of them.
    public function up(): void
    {
        Schema::create('service_item_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_item_id')->constrained('service_items')->cascadeOnDelete();
            $table->string('category', 80)->nullable();
            $table->string('type', 10)->default('image'); // image | video
            $table->string('path');              // the file shown by default (image 1280 px WebP, video 720p MP4)
            $table->string('thumb')->nullable(); // small picture / video poster
            $table->string('full')->nullable();  // the high-resolution version (image 1920 px WebP, video 1080p MP4)
            $table->unsignedSmallInteger('width')->nullable();
            $table->unsignedSmallInteger('height')->nullable();
            $table->unsignedBigInteger('original_size')->default(0);
            $table->unsignedBigInteger('stored_size')->default(0);
            $table->boolean('compressed')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['service_item_id', 'sort_order']);
        });

        $this->importExisting();
    }

    private function importExisting(): void
    {
        $labels = config('service_designs.labels', []);
        foreach (config('service_designs.items', []) as $slug => $folders) {
            $item = DB::table('service_items')->where('slug', $slug)->first();
            if (!$item) {
                continue;
            }
            // the same order the page used: one picture from each category in turn
            $by = [];
            foreach ($folders as $f) {
                $files = glob(public_path('assets/img/designs/' . $f . '/*.webp')) ?: [];
                sort($files);
                $by[$f] = $files;
            }
            $order = 0;
            for ($n = 0, $max = $by ? max(array_map('count', $by)) : 0; $n < $max; $n++) {
                foreach ($by as $f => $files) {
                    if (!isset($files[$n])) {
                        continue;
                    }
                    $rel = 'assets/img/designs/' . $f . '/' . basename($files[$n]);
                    $size = (int) @filesize($files[$n]);
                    $dim = @getimagesize($files[$n]) ?: [null, null];
                    DB::table('service_item_media')->insert([
                        'service_item_id' => $item->id,
                        'category' => $labels[$f] ?? Str::headline($f),
                        'type' => 'image',
                        'path' => $rel,
                        'width' => $dim[0],
                        'height' => $dim[1],
                        'original_size' => $size,
                        'stored_size' => $size,
                        'compressed' => true,
                        'sort_order' => $order++,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('service_item_media');
    }
};
