<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnalysisFinding extends Model
{
    protected $fillable = [
        'analysis_id',
        'category',
        'finding',
        'evidence',
        'recommendation',
        'evidence_reference',
    ];

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(InterviewAnalysis::class, 'analysis_id');
    }
}