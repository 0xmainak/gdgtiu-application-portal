import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Submission } from '@/models/Submission';
import { Application } from '@/models/Application';
import { Domain } from '@/models/Domain';
import { requireAdminPanelAccess } from '@/lib/auth/guards';

export async function GET(request: Request) {
  try {
    await requireAdminPanelAccess();
    await dbConnect();

    const url = new URL(request.url);
    const appId = url.searchParams.get('applicationId');

    if (!appId) {
      // Return list of applications for the dropdown
      const apps = await Application.find({}, '_id title endAt').sort({ createdAt: -1 }).lean();
      return NextResponse.json({ applications: apps });
    }

    // Compute stats for a specific application
    const domains = await Domain.find({}).lean();
    const domainMap = domains.reduce((acc, d) => {
      acc[d._id.toString()] = d.name;
      return acc;
    }, {} as Record<string, string>);

    const submissions = await Submission.find({ applicationId: appId })
      .select('domainIds status domainReviews')
      .lean();

    // 1. How many people applied in how many domains
    const domainCounts: Record<string, number> = {};
    const totalApplicants = submissions.length;

    // 2. Selection ratios per domain & total
    const statusCounts: Record<string, number> = {
      PENDING: 0,
      REVIEW_LATER: 0,
      SHORTLISTED: 0,
      REJECTED: 0,
    };
    
    const domainStatusCounts: Record<string, Record<string, number>> = {};
    for (const d of domains) {
      domainCounts[d._id.toString()] = 0;
      domainStatusCounts[d._id.toString()] = {
        PENDING: 0,
        REVIEW_LATER: 0,
        SHORTLISTED: 0,
        REJECTED: 0,
      };
    }

    for (const sub of submissions) {
      // Compute aggregated overall status
      let aggregatedStatus = sub.status || 'PENDING';
      
      if (sub.domainReviews && sub.domainReviews.length > 0) {
        // If domainReviews exist, calculate derived status
        const statuses = sub.domainReviews.map((r: any) => r.status);
        if (statuses.includes('SHORTLISTED')) aggregatedStatus = 'SHORTLISTED';
        else if (statuses.includes('REVIEW_LATER')) aggregatedStatus = 'REVIEW_LATER';
        else if (statuses.includes('PENDING')) aggregatedStatus = 'PENDING';
        else if (statuses.every(s => s === 'REJECTED')) aggregatedStatus = 'REJECTED';
      }

      // Total selection ratios based on overall submission status
      if (aggregatedStatus) {
        statusCounts[aggregatedStatus] = (statusCounts[aggregatedStatus] || 0) + 1;
      }
      
      // Domain counts
      if (sub.domainIds && sub.domainIds.length > 0) {
        for (const dId of sub.domainIds) {
          const didStr = dId.toString();
          if (domainCounts[didStr] !== undefined) {
            domainCounts[didStr]++;
            
            // Check domainReviews first for the specific status
            let dStatus = sub.status;
            if (sub.domainReviews) {
              const review = sub.domainReviews.find((r: any) => r.domainId.toString() === didStr);
              if (review) {
                dStatus = review.status;
              }
            }
            
            if (dStatus) {
              domainStatusCounts[didStr][dStatus]++;
            }
          }
        }
      } else {
        // If no domains selected, maybe count as 'General' or skip
      }
    }

    // Format for recharts
    const domainAppliedChartData = Object.keys(domainCounts)
      .filter(dId => domainCounts[dId] > 0)
      .map(dId => ({
        name: domainMap[dId] || 'Unknown',
        count: domainCounts[dId]
      }))
      .sort((a, b) => b.count - a.count);

    const overallStatusChartData = [
      { name: 'Selected (Shortlisted)', value: statusCounts['SHORTLISTED'] || 0, fill: '#10b981' },
      { name: 'Rejected', value: statusCounts['REJECTED'] || 0, fill: '#f43f5e' },
      { name: 'Review Later', value: statusCounts['REVIEW_LATER'] || 0, fill: '#f59e0b' },
      { name: 'Pending', value: statusCounts['PENDING'] || 0, fill: '#6b7280' },
    ].filter(s => s.value > 0);

    const domainStatusChartData = Object.keys(domainStatusCounts)
      .filter(dId => domainCounts[dId] > 0)
      .map(dId => ({
        name: domainMap[dId] || 'Unknown',
        Shortlisted: domainStatusCounts[dId]['SHORTLISTED'] || 0,
        Rejected: domainStatusCounts[dId]['REJECTED'] || 0,
        'Review Later': domainStatusCounts[dId]['REVIEW_LATER'] || 0,
        Pending: domainStatusCounts[dId]['PENDING'] || 0,
      }));

    return NextResponse.json({
      totalApplicants,
      domainAppliedChartData,
      overallStatusChartData,
      domainStatusChartData
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
