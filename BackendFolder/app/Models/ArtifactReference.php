<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArtifactReference extends Model
{
    protected $fillable = [
        'artifact_id',
        'title',
        'authors',
        'publication_year',
        'url',
        'citation',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'publication_year' => 'integer',
        ];
    }

    public function artifact(): BelongsTo
    {
        return $this->belongsTo(ProjectArtifact::class, 'artifact_id');
    }
}