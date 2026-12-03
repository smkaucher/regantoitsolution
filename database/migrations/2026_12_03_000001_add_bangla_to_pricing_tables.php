<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Bangla text for every pricing text, written in Admin > Pricing and shown when a visitor switches to Bangla. */
    public function up(): void
    {
        Schema::table('pricing_groups', function (Blueprint $table) {
            $table->string('title_bn', 255)->nullable()->after('subtitle');
            $table->string('subtitle_bn', 600)->nullable()->after('title_bn');
        });

        Schema::table('pricing_plans', function (Blueprint $table) {
            $table->string('name_bn', 255)->nullable()->after('name');
            $table->string('tagline_bn', 600)->nullable()->after('tagline');
            $table->string('price_note_bn', 120)->nullable()->after('price_note');
            $table->json('points_bn')->nullable()->after('points');
            $table->string('badge_bn', 80)->nullable()->after('badge');
        });
    }

    public function down(): void
    {
        Schema::table('pricing_plans', fn (Blueprint $t) => $t->dropColumn(['name_bn', 'tagline_bn', 'price_note_bn', 'points_bn', 'badge_bn']));
        Schema::table('pricing_groups', fn (Blueprint $t) => $t->dropColumn(['title_bn', 'subtitle_bn']));
    }
};
