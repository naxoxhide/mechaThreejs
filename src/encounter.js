// The pickup clock runs while the shared escape is held at the decision.
// Use the same shot times for the tracer, sound and physical reaction.
export const shots=[
  {at:1.17,pickup:true,alreadyLow:true,point:[1.91,1.42,-7.49]},
  {at:6.65,pickup:true,point:[2.5,1.17,-7.535]},
  {at:185.64,point:[.27,.036,-5.52],floor:true},
  {at:186.19,point:[.11,.036,-6.02],floor:true},
  {at:208.69,point:[1.37,1.32,-7.49]},
  {at:222.16,point:[.19,1.93,-7.005]},
  {at:236.95,point:[-.29,.036,-6.19],floor:true},
  {at:241.8,point:[-1.57,1.35,-7.38]}
];

export const dryClicks=[2.52,5.84];

// Compress the turn and draw without rushing the glance at the dead cell.
export function pickupPose(u){
  if(u<dryClicks[0]) return u*3.5/dryClicks[0];
  if(u<dryClicks[1]) return 3.5+(u-dryClicks[0])*3.6/(dryClicks[1]-dryClicks[0]);
  return 7.1+(u-dryClicks[1])*1.22;
}
