<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InterviewAnalysis extends Model
{
    protected $fillable = [
        'project_id',
        'project_file_id',
        'title',
        'summary',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function projectFile(): BelongsTo
    {
        return $this->belongsTo(ProjectFile::class);
    }

    public function findings(): HasMany
    {
        return $this->hasMany(AnalysisFinding::class, 'analysis_id');
    }
}