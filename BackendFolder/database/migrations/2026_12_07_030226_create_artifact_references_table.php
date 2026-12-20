
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('artifact_references', function (Blueprint $table) {
            $table->id();

            $table->foreignId('artifact_id')
                ->constrained('project_artifacts')
                ->cascadeOnDelete();

            $table->string('title');
            $table->string('authors', 255)->nullable();
            $table->year('publication_year')->nullable();
            $table->string('url', 1000)->nullable();
            $table->text('citation')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('artifact_references');
    }
};
