const DashboardService = require('../services/DashboardService');

exports.getAdminDashboard = async (req, res) => {
  try {
    const data = await DashboardService.getAdminDashboardData();
    res.status(200).json({
      status: 'success',
      data
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: err.message
    });
  }
};

exports.getPhysioDashboard = async (req, res) => {
  try {
    const data = await DashboardService.getPhysioDashboardData();
    res.status(200).json({
      status: 'success',
      data
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: err.message
    });
  }
};
