<?php

namespace App\Services\AI\Data;

final readonly class AIUsage
{
    public function __construct(
        public ?int $inputTokens = null,
        public ?int $outputTokens = null,
        public ?int $totalTokens = null,
    ) {}
}
