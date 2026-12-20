
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_findings', function (Blueprint $table) {
            $table->id();

            $table->foreignId('analysis_id')
                ->constrained('interview_analyses')
                ->cascadeOnDelete();

            $table->string('category', 30);
            $table->text('finding');
            $table->text('evidence')->nullable();
            $table->text('recommendation')->nullable();
            $table->string('evidence_reference', 100)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_findings');
    }
};
