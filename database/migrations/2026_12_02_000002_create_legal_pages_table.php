<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Privacy Policy and Terms & Conditions, edited in Admin > Legal pages. Rows are created on first use (App\Support\LegalDefaults). */
    public function up(): void
    {
        Schema::create('legal_pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 60)->unique();      // privacy-policy | terms-and-conditions
            $table->string('title', 150);
            $table->string('lead', 300)->nullable();   // the line under the page title
            $table->longText('body')->nullable();      // HTML; each <h2> starts a numbered section
            $table->boolean('is_active')->default(true); // off: the page is gone and its footer link too
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('legal_pages');
    }
};
