<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Campaign pop-ups for the home page, managed in Admin > Campaigns. */
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->string('title', 160);
            $table->string('title_bn', 255)->nullable();
            $table->text('body')->nullable();
            $table->text('body_bn')->nullable();
            $table->string('image')->nullable();
            $table->string('button_text', 60)->nullable();
            $table->string('button_text_bn', 120)->nullable();
            $table->string('button_url', 500)->nullable();
            $table->dateTime('starts_at')->nullable();           // stored in UTC; the admin types Bangladesh time
            $table->dateTime('ends_at')->nullable();
            $table->unsignedSmallInteger('delay_seconds')->default(2);
            $table->string('frequency', 12)->default('daily');   // always | session | daily | once
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaigns');
    }
};
