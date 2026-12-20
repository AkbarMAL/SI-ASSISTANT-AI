<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class PurgeQuarantinedProjectFile implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 5;

    public array $backoff = [5, 15, 60, 180];

    public function __construct(public string $quarantinePath) {}

    public function handle(): void
    {
        $disk = Storage::disk('local');

        if ($disk->exists($this->quarantinePath) && ! $disk->delete($this->quarantinePath)) {
            throw new RuntimeException('The quarantined project file could not be deleted.');
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::critical('A quarantined project file could not be deleted after queue retries.', [
            'quarantine_path' => $this->quarantinePath,
            'exception' => $exception?->getMessage(),
        ]);
    }
}
