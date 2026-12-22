<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** One row per visit (not per page), read in Admin > Site traffic. */
    public function up(): void
    {
        Schema::create('site_visits', function (Blueprint $table) {
            $table->id();
            $table->uuid('visitor_id');                    // the browser's "visitor" cookie
            $table->boolean('is_new')->default(true);      // this browser's first visit ever
            $table->string('source', 20);                  // see SiteVisit::SOURCES
            $table->string('referrer', 190)->nullable();   // host of the site the visitor came from
            $table->string('campaign', 190)->nullable();   // utm_campaign
            $table->string('ad', 190)->nullable();         // utm_content
            $table->json('pages')->nullable();             // paths opened, in order (the first 30)
            $table->unsignedInteger('page_views')->default(1);
            $table->string('device', 60)->nullable();      // "Mobile, Chrome, Android"
            $table->string('ip', 45)->nullable();
            // The brief sent during this visit: it is how an unknown visitor gets a name.
            $table->foreignId('project_request_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamps();
            $table->index(['created_at', 'source']);
            $table->index(['visitor_id', 'last_seen_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_visits');
    }
};
