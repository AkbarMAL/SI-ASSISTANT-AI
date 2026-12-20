<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectArtifact extends Model
{
    protected $fillable = [
        'project_id',
        'artifact_type',
        'title',
        'content',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function references(): HasMany
    {
        return $this->hasMany(ArtifactReference::class, 'artifact_id');
    }
}