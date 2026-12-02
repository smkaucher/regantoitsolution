<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Pricing: categories (e.g. "Website", "Combo packages") that hold plans (Basic / Medium / Advance...), managed in Admin > Pricing. */
    public function up(): void
    {
        Schema::create('pricing_groups', function (Blueprint $table) {
            $table->id();
            $table->string('title', 120);
            $table->string('subtitle', 300)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('pricing_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pricing_group_id')->constrained('pricing_groups')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('tagline', 300)->nullable();
            $table->unsignedInteger('price')->nullable();      // BDT; empty = "Custom quote"
            $table->string('price_note', 60)->nullable();      // "one-time", "starting from", "per month"...
            $table->json('points')->nullable();                // what is included, one line each
            $table->json('service_item_ids')->nullable();      // services (ServiceItem ids) bundled in this plan
            $table->string('badge', 40)->nullable();           // "Most popular"
            $table->boolean('is_featured')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('project_requests', function (Blueprint $table) {
            $table->string('package', 255)->nullable()->after('services'); // the plan the visitor chose, as text at that time
        });
    }

    public function down(): void
    {
        Schema::table('project_requests', fn (Blueprint $t) => $t->dropColumn('package'));
        Schema::dropIfExists('pricing_plans');
        Schema::dropIfExists('pricing_groups');
    }
};
